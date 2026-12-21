import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { safeJsonParse } from '../utils/safeJson.js';
import { analyzeResumeContent } from '../ai/resumeScoring.service.js';
import { extractStructuredResume, ParsedResumeData } from '../services/resumeParser.service.js';
import { createNotification, logActivity } from '../services/audit.service.js';

const router = Router();
router.use(authenticate);

function formatAnalysis(a: {
  id: string;
  resumeId: string;
  overallScore: number;
  structureScore: number;
  summaryScore: number;
  skillsScore: number;
  experienceScore: number;
  projectsScore: number;
  educationScore: number;
  readabilityScore: number;
  keywordCoverageScore: number;
  strengths: string;
  weaknesses: string;
  missingSections: string;
  formattingIssues: string;
  suggestions: string;
  bulletImprovements: string;
  disclaimer: string;
  isDemoMode: boolean;
  modelUsed: string | null;
  tokensUsed: number;
  estimatedCostUsd: number;
  createdAt: Date;
  resume?: { id: string; title: string; fileName: string };
}) {
  return {
    id: a.id,
    resumeId: a.resumeId,
    resume: a.resume,
    overallScore: a.overallScore,
    scores: {
      structure: a.structureScore,
      summary: a.summaryScore,
      skills: a.skillsScore,
      experience: a.experienceScore,
      projects: a.projectsScore,
      education: a.educationScore,
      readability: a.readabilityScore,
      keywordCoverage: a.keywordCoverageScore,
    },
    strengths: safeJsonParse<string[]>(a.strengths, []),
    weaknesses: safeJsonParse<string[]>(a.weaknesses, []),
    missingSections: safeJsonParse<string[]>(a.missingSections, []),
    formattingIssues: safeJsonParse<string[]>(a.formattingIssues, []),
    suggestions: safeJsonParse<Array<{ section: string; priority: string; advice: string }>>(a.suggestions, []),
    bulletImprovements: safeJsonParse<Array<{ original: string; suggested: string; reason: string }>>(a.bulletImprovements, []),
    disclaimer: a.disclaimer,
    isDemoMode: a.isDemoMode,
    modelUsed: a.modelUsed,
    tokensUsed: a.tokensUsed,
    estimatedCostUsd: a.estimatedCostUsd,
    createdAt: a.createdAt,
  };
}

router.get('/history', async (req, res, next) => {
  try {
    const history = await prisma.resumeAnalysis.findMany({
      where: { userId: req.user!.id },
      include: { resume: { select: { id: true, title: true, fileName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    sendSuccess(res, history.map(formatAnalysis));
  } catch (err) {
    next(err);
  }
});

router.post('/:resumeId', async (req, res, next) => {
  try {
    const resume = await prisma.resume.findFirst({
      where: { id: req.params.resumeId, userId: req.user!.id },
    });
    if (!resume) throw AppError.notFound('Resume not found');

    const rawText = resume.rawText || `${resume.title} ${resume.fileName}`;
    const parsed = safeJsonParse<ParsedResumeData>(resume.parsedData, extractStructuredResume(rawText));

    const result = await analyzeResumeContent(rawText, parsed);
    const saved = await prisma.resumeAnalysis.create({
      data: {
        userId: req.user!.id,
        resumeId: resume.id,
        overallScore: result.data.overallScore,
        structureScore: result.data.structureScore,
        summaryScore: result.data.summaryScore,
        skillsScore: result.data.skillsScore,
        experienceScore: result.data.experienceScore,
        projectsScore: result.data.projectsScore,
        educationScore: result.data.educationScore,
        readabilityScore: result.data.readabilityScore,
        keywordCoverageScore: result.data.keywordCoverageScore,
        strengths: JSON.stringify(result.data.strengths),
        weaknesses: JSON.stringify(result.data.weaknesses),
        missingSections: JSON.stringify(result.data.missingSections),
        formattingIssues: JSON.stringify(result.data.formattingIssues),
        suggestions: JSON.stringify(result.data.suggestions),
        bulletImprovements: JSON.stringify(result.data.bulletImprovements),
        disclaimer: result.disclaimer,
        isDemoMode: result.isDemoMode,
        modelUsed: result.modelUsed,
        tokensUsed: result.tokensUsed,
        estimatedCostUsd: result.estimatedCostUsd,
      },
      include: { resume: { select: { id: true, title: true, fileName: true } } },
    });

    await createNotification({
      userId: req.user!.id,
      type: 'ANALYSIS',
      title: 'Resume Analysis Complete',
      message: `Your resume "${resume.title}" received an estimated quality score of ${saved.overallScore}/100.`,
      link: `/analyzer/${resume.id}`,
    });

    await logActivity({
      userId: req.user!.id,
      action: 'RESUME_ANALYZED',
      entityType: 'ResumeAnalysis',
      entityId: saved.id,
      metadata: { score: saved.overallScore, isDemoMode: saved.isDemoMode },
    });

    sendSuccess(res, formatAnalysis(saved), 201);
  } catch (err) {
    next(err);
  }
});

router.get('/:resumeId', async (req, res, next) => {
  try {
    const analyses = await prisma.resumeAnalysis.findMany({
      where: { resumeId: req.params.resumeId, userId: req.user!.id },
      include: { resume: { select: { id: true, title: true, fileName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    if (!analyses.length) throw AppError.notFound('No analysis found for this resume yet.');
    sendSuccess(res, { latest: formatAnalysis(analyses[0]), history: analyses.map(formatAnalysis) });
  } catch (err) {
    next(err);
  }
});

export default router;
