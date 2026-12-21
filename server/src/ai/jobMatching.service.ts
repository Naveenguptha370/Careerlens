import { z } from 'zod';
import { ParsedResumeData } from '../services/resumeParser.service.js';
import { AI_DISCLAIMER_MATCH, callStructuredOpenAI, fenceUntrustedText } from './openaiClient.js';

export const jobMatchOutputSchema = z.object({
  compatibilityScore: z.number().int().min(0).max(100),
  matchedSkills: z.array(z.string()).max(25),
  missingSkills: z.array(z.string()).max(25),
  partialSkills: z.array(z.string()).max(15),
  experienceGaps: z.array(z.string()).max(10),
  keywordCoverage: z.number().int().min(0).max(100),
  recommendations: z.array(z.string()).max(10),
});

export type JobMatchOutput = z.infer<typeof jobMatchOutputSchema>;

function normalize(items: string[]): string[] {
  return [...new Set(items.map((s) => s.trim()).filter(Boolean))];
}

function deterministicMatch(resumeText: string, parsed: ParsedResumeData, jobText: string, requiredSkills: string[], preferredSkills: string[]): JobMatchOutput {
  const lowerResume = resumeText.toLowerCase();
  const resumeSkillSet = new Set(parsed.skills.map((s) => s.toLowerCase()));

  const targetSkills = normalize([...requiredSkills, ...preferredSkills]);
  const fallbackTerms = targetSkills.length
    ? targetSkills
    : ['JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL', 'Docker', 'AWS', 'REST API', 'Git', 'Testing'].filter((t) =>
        jobText.toLowerCase().includes(t.toLowerCase())
      );

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const partialSkills: string[] = [];

  for (const skill of fallbackTerms) {
    const key = skill.toLowerCase();
    if (resumeSkillSet.has(key) || lowerResume.includes(key)) {
      matchedSkills.push(skill);
    } else if (key.includes(' ') && key.split(' ').some((part) => part.length > 3 && lowerResume.includes(part))) {
      partialSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const total = Math.max(1, fallbackTerms.length);
  const keywordCoverage = Math.round(((matchedSkills.length + partialSkills.length * 0.5) / total) * 100);
  const compatibilityScore = Math.min(96, Math.max(25, Math.round(keywordCoverage * 0.8 + (parsed.experience.length ? 16 : 6))));

  const experienceGaps: string[] = [];
  if (missingSkills.length) {
    experienceGaps.push(`Add demonstrated project or work context for: ${missingSkills.slice(0, 4).join(', ')}.`);
  }
  if (/senior|lead|\b5\+?\s*years/i.test(jobText) && parsed.experience.length < 4) {
    experienceGaps.push('Role appears to seek senior-level ownership; highlight architecture and mentoring impact if applicable.');
  }

  const recommendations = [
    missingSkills.length
      ? `Prioritize learning or evidencing missing skills: ${missingSkills.slice(0, 5).join(', ')}.`
      : 'Your listed skills strongly align with the extracted job requirements.',
    'Mirror exact role terminology naturally in your summary and project bullets only where genuinely true.',
    'Quantify relevant outcomes (performance, reliability, user reach) to strengthen recruiter clarity.',
  ];

  return {
    compatibilityScore,
    matchedSkills,
    missingSkills,
    partialSkills,
    experienceGaps,
    keywordCoverage,
    recommendations,
  };
}

export async function matchResumeToJob(params: {
  resumeText: string;
  parsedResume: ParsedResumeData;
  jobTitle: string;
  company: string;
  jobDescription: string;
  requiredSkills: string[];
  preferredSkills: string[];
}) {
  const aiResponse = await callStructuredOpenAI({
    systemPrompt: `You are CareerLens Job Matcher. Compare the candidate resume against the job description. Return JSON with compatibilityScore (0-100), matchedSkills, missingSkills, partialSkills, experienceGaps, keywordCoverage (0-100), and recommendations. Never claim the score guarantees an interview or offer.`,
    userPrompt: `Role: ${params.jobTitle} at ${params.company}\n${fenceUntrustedText('RESUME', params.resumeText)}\n${fenceUntrustedText('JOB_DESCRIPTION', params.jobDescription)}`,
    validate: (json) => jobMatchOutputSchema.parse(json),
  });

  if (aiResponse) {
    return {
      data: aiResponse.result,
      disclaimer: AI_DISCLAIMER_MATCH,
      isDemoMode: false,
      modelUsed: aiResponse.modelUsed,
      tokensUsed: aiResponse.tokensUsed,
      estimatedCostUsd: aiResponse.estimatedCostUsd,
    };
  }

  return {
    data: deterministicMatch(params.resumeText, params.parsedResume, params.jobDescription, params.requiredSkills, params.preferredSkills),
    disclaimer: `${AI_DISCLAIMER_MATCH} (Generated in explicit deterministic demo mode because OPENAI_API_KEY is not configured.)`,
    isDemoMode: true,
    modelUsed: 'deterministic-demo-v1',
    tokensUsed: 0,
    estimatedCostUsd: 0,
  };
}
