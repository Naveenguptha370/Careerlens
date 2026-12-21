import { z } from 'zod';
import { ParsedResumeData } from '../services/resumeParser.service.js';
import { AI_DISCLAIMER_RESUME, callStructuredOpenAI, fenceUntrustedText } from './openaiClient.js';

export const resumeAnalysisOutputSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  structureScore: z.number().int().min(0).max(100),
  summaryScore: z.number().int().min(0).max(100),
  skillsScore: z.number().int().min(0).max(100),
  experienceScore: z.number().int().min(0).max(100),
  projectsScore: z.number().int().min(0).max(100),
  educationScore: z.number().int().min(0).max(100),
  readabilityScore: z.number().int().min(0).max(100),
  keywordCoverageScore: z.number().int().min(0).max(100),
  strengths: z.array(z.string()).max(8),
  weaknesses: z.array(z.string()).max(8),
  missingSections: z.array(z.string()).max(8),
  formattingIssues: z.array(z.string()).max(8),
  suggestions: z.array(
    z.object({
      section: z.string(),
      priority: z.enum(['HIGH', 'MEDIUM', 'LOW']),
      advice: z.string(),
    })
  ).max(10),
  bulletImprovements: z.array(
    z.object({
      original: z.string(),
      suggested: z.string(),
      reason: z.string(),
    })
  ).max(6),
});

export type ResumeAnalysisOutput = z.infer<typeof resumeAnalysisOutputSchema>;

function deterministicAnalysis(rawText: string, parsed: ParsedResumeData): ResumeAnalysisOutput {
  const words = rawText.trim().split(/\s+/).filter(Boolean).length;
  const hasContact = Boolean(parsed.email && parsed.phone);
  const summaryScore = parsed.summary ? (parsed.summary.length > 80 ? 84 : 68) : 40;
  const skillsScore = Math.min(95, 35 + parsed.skills.length * 6);
  const experienceScore = parsed.experience.length ? Math.min(92, 55 + parsed.experience.length * 6) : 35;
  const projectsScore = parsed.projects.length ? Math.min(90, 55 + parsed.projects.length * 7) : 45;
  const educationScore = parsed.education.length ? 85 : 40;
  const structureScore = Math.min(95, (hasContact ? 30 : 10) + (parsed.summary ? 15 : 0) + (parsed.experience.length ? 20 : 0) + (parsed.skills.length ? 15 : 0) + (parsed.education.length ? 15 : 0));
  const readabilityScore = words >= 220 && words <= 950 ? 86 : words < 220 ? 58 : 70;
  const keywordCoverageScore = Math.min(92, 30 + parsed.skills.length * 6);

  const overallScore = Math.round(
    structureScore * 0.15 +
      summaryScore * 0.12 +
      skillsScore * 0.16 +
      experienceScore * 0.2 +
      projectsScore * 0.1 +
      educationScore * 0.07 +
      readabilityScore * 0.1 +
      keywordCoverageScore * 0.1
  );

  const missingSections: string[] = [];
  if (!parsed.summary) missingSections.push('Professional Summary');
  if (!parsed.experience.length) missingSections.push('Work Experience');
  if (!parsed.projects.length) missingSections.push('Projects');
  if (!parsed.education.length) missingSections.push('Education');
  if (!parsed.certifications.length) missingSections.push('Certifications');

  const strengths: string[] = [];
  if (hasContact) strengths.push('Clear contact details detected (email and phone).');
  if (parsed.skills.length >= 6) strengths.push(`Strong technical keyword presence (${parsed.skills.length} recognized skills).`);
  if (parsed.experience.length >= 3) strengths.push('Work experience section contains multiple detailed entries.');
  if (parsed.projects.length >= 2) strengths.push('Projects section helps showcase hands-on capability.');
  if (!strengths.length) strengths.push('Resume uploaded and parsed successfully for baseline review.');

  const weaknesses: string[] = [];
  if (!parsed.summary) weaknesses.push('Missing a concise professional summary tailored to your target role.');
  if (parsed.skills.length < 5) weaknesses.push('Relatively few recognized industry keywords detected.');
  if (words < 220) weaknesses.push('Content length appears brief; consider quantifying outcomes and scope.');
  if (!/\d+%|\$\d+|\d+\+/.test(rawText)) weaknesses.push('Limited measurable metrics (percentages, scale, or impact figures).');

  const formattingIssues: string[] = [];
  if (words > 1100) formattingIssues.push('Document may exceed ideal 1–2 page recruiter scanning length.');
  if (!parsed.email) formattingIssues.push('No email address detected in plain text extraction.');

  const suggestions: ResumeAnalysisOutput['suggestions'] = [
    {
      section: 'Experience',
      priority: 'HIGH',
      advice: 'Start bullet points with strong action verbs and include measurable outcomes without exaggerating results.',
    },
    {
      section: 'Summary',
      priority: parsed.summary ? 'MEDIUM' : 'HIGH',
      advice: 'Add a 2–3 sentence summary highlighting your core stack, domain focus, and target role.',
    },
    {
      section: 'Skills',
      priority: parsed.skills.length < 8 ? 'HIGH' : 'LOW',
      advice: 'Group skills into Languages, Frameworks, Cloud/DevOps, and Databases for faster scanning.',
    },
  ];

  const firstExp = parsed.experience[0] || 'Worked on building and maintaining web application features for the team.';
  const bulletImprovements = [
    {
      original: firstExp.slice(0, 140),
      suggested: `Engineered and maintained core product features, collaborating cross-functionally to improve reliability and delivery speed. (Verify exact metrics before approving.)`,
      reason: 'Uses a stronger action verb and emphasizes engineering impact while requiring user review.',
    },
  ];

  return {
    overallScore,
    structureScore,
    summaryScore,
    skillsScore,
    experienceScore,
    projectsScore,
    educationScore,
    readabilityScore,
    keywordCoverageScore,
    strengths,
    weaknesses,
    missingSections,
    formattingIssues,
    suggestions,
    bulletImprovements,
  };
}

export async function analyzeResumeContent(rawText: string, parsed: ParsedResumeData) {
  const aiResponse = await callStructuredOpenAI({
    systemPrompt: `You are CareerLens Resume Analyzer. Score the resume honestly from 0-100 across overallScore, structureScore, summaryScore, skillsScore, experienceScore, projectsScore, educationScore, readabilityScore, keywordCoverageScore. Return strengths, weaknesses, missingSections, formattingIssues, suggestions ([{section, priority: HIGH|MEDIUM|LOW, advice}]), and bulletImprovements ([{original, suggested, reason}]). Never fabricate candidate qualifications.`,
    userPrompt: `Analyze this resume:\n${fenceUntrustedText('RESUME', rawText)}`,
    validate: (json) => resumeAnalysisOutputSchema.parse(json),
  });

  if (aiResponse) {
    return {
      data: aiResponse.result,
      disclaimer: AI_DISCLAIMER_RESUME,
      isDemoMode: false,
      modelUsed: aiResponse.modelUsed,
      tokensUsed: aiResponse.tokensUsed,
      estimatedCostUsd: aiResponse.estimatedCostUsd,
    };
  }

  return {
    data: deterministicAnalysis(rawText, parsed),
    disclaimer: `${AI_DISCLAIMER_RESUME} (Generated in explicit deterministic demo mode because OPENAI_API_KEY is not configured.)`,
    isDemoMode: true,
    modelUsed: 'deterministic-demo-v1',
    tokensUsed: 0,
    estimatedCostUsd: 0,
  };
}
