import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { safeJsonParse } from '../utils/safeJson.js';
import { matchResumeToJob } from '../ai/jobMatching.service.js';
import { extractStructuredResume, ParsedResumeData } from '../services/resumeParser.service.js';
import { logActivity } from '../services/audit.service.js';

const router = Router();
router.use(authenticate);

const matchSchema = z.object({
  resumeId: z.string().min(1),
  jobDescriptionId: z.string().optional(),
  title: z.string().trim().min(2).max(160).optional(),
  company: z.string().trim().min(1).max(140).optional(),
  description: z.string().trim().min(20).max(20000).optional(),
  requiredSkills: z.array(z.string()).optional(),
  preferredSkills: z.array(z.string()).optional(),
});

function formatMatch(m: {
  id: string;
  resumeId: string;
  jobDescriptionId: string;
  compatibilityScore: number;
  matchedSkills: string;
  missingSkills: string;
  partialSkills: string;
  experienceGaps: string;
  keywordCoverage: number;
  recommendations: string;
  disclaimer: string;
  isDemoMode: boolean;
  modelUsed: string | null;
  createdAt: Date;
  resume?: { id: string; title: string; fileName: string };
  jobDescription?: { id: string; title: string; company: string; location: string | null };
}) {
  return {
    id: m.id,
    resumeId: m.resumeId,
    jobDescriptionId: m.jobDescriptionId,
    resume: m.resume,
    jobDescription: m.jobDescription,
    compatibilityScore: m.compatibilityScore,
    matchedSkills: safeJsonParse<string[]>(m.matchedSkills, []),
    missingSkills: safeJsonParse<string[]>(m.missingSkills, []),
    partialSkills: safeJsonParse<string[]>(m.partialSkills, []),
    experienceGaps: safeJsonParse<string[]>(m.experienceGaps, []),
    keywordCoverage: m.keywordCoverage,
    recommendations: safeJsonParse<string[]>(m.recommendations, []),
    disclaimer: m.disclaimer,
    isDemoMode: m.isDemoMode,
    modelUsed: m.modelUsed,
    createdAt: m.createdAt,
  };
}

router.post('/', validate(matchSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof matchSchema>;
    const resume = await prisma.resume.findFirst({ where: { id: body.resumeId, userId: req.user!.id } });
    if (!resume) throw AppError.notFound('Selected resume not found.');

    let job = body.jobDescriptionId
      ? await prisma.jobDescription.findFirst({
          where: { id: body.jobDescriptionId, OR: [{ isCatalog: true }, { userId: req.user!.id }] },
        })
      : null;

    if (!job) {
      if (!body.description || !body.title || !body.company) {
        throw AppError.badRequest('Select a saved job or provide title, company, and job description.');
      }
      job = await prisma.jobDescription.create({
        data: {
          userId: req.user!.id,
          title: body.title,
          company: body.company,
          description: body.description,
          requiredSkills: JSON.stringify(body.requiredSkills ?? []),
          preferredSkills: JSON.stringify(body.preferredSkills ?? []),
          isCatalog: false,
        },
      });
    }

    const resumeText = resume.rawText || `${resume.title} ${resume.fileName}`;
    const parsedResume = safeJsonParse<ParsedResumeData>(resume.parsedData, extractStructuredResume(resumeText));
    const requiredSkills = safeJsonParse<string[]>(job.requiredSkills, []);
    const preferredSkills = safeJsonParse<string[]>(job.preferredSkills, []);

    const matchResult = await matchResumeToJob({
      resumeText,
      parsedResume,
      jobTitle: job.title,
      company: job.company,
      jobDescription: job.description,
      requiredSkills,
      preferredSkills,
    });

    const saved = await prisma.jobMatch.create({
      data: {
        userId: req.user!.id,
        resumeId: resume.id,
        jobDescriptionId: job.id,
        compatibilityScore: matchResult.data.compatibilityScore,
        matchedSkills: JSON.stringify(matchResult.data.matchedSkills),
        missingSkills: JSON.stringify(matchResult.data.missingSkills),
        partialSkills: JSON.stringify(matchResult.data.partialSkills),
        experienceGaps: JSON.stringify(matchResult.data.experienceGaps),
        keywordCoverage: matchResult.data.keywordCoverage,
        recommendations: JSON.stringify(matchResult.data.recommendations),
        disclaimer: matchResult.disclaimer,
        isDemoMode: matchResult.isDemoMode,
        modelUsed: matchResult.modelUsed,
        tokensUsed: matchResult.tokensUsed,
        estimatedCostUsd: matchResult.estimatedCostUsd,
      },
      include: {
        resume: { select: { id: true, title: true, fileName: true } },
        jobDescription: { select: { id: true, title: true, company: true, location: true } },
      },
    });

    await logActivity({
      userId: req.user!.id,
      action: 'JOB_MATCH_CREATED',
      entityType: 'JobMatch',
      entityId: saved.id,
      metadata: { score: saved.compatibilityScore },
    });

    sendSuccess(res, formatMatch(saved), 201);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const matches = await prisma.jobMatch.findMany({
      where: { userId: req.user!.id },
      include: {
        resume: { select: { id: true, title: true, fileName: true } },
        jobDescription: { select: { id: true, title: true, company: true, location: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    sendSuccess(res, matches.map(formatMatch));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const match = await prisma.jobMatch.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
      include: {
        resume: { select: { id: true, title: true, fileName: true } },
        jobDescription: { select: { id: true, title: true, company: true, location: true } },
      },
    });
    if (!match) throw AppError.notFound('Job match record not found.');
    sendSuccess(res, formatMatch(match));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.jobMatch.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Job match record not found.');
    await prisma.jobMatch.delete({ where: { id: existing.id } });
    sendSuccess(res, { message: 'Job match deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
