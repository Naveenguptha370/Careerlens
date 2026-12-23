import { z } from 'zod';

export const skillGapSchema = z.object({
  userSkills: z.array(z.string().min(1)).max(100),
  requirements: z
    .array(
      z.object({
        name: z.string().min(1),
        weight: z.number().int().min(1).max(10).optional(),
        required: z.boolean().optional(),
      })
    )
    .min(1)
    .max(50),
});

export const keywordDensitySchema = z.object({
  resumeText: z.string().min(10).max(50000),
  targetKeywords: z.array(z.string().min(1)).min(1).max(50),
});

export const coverLetterSchema = z.object({
  candidateName: z.string().min(2).max(120),
  targetRole: z.string().min(2).max(120),
  companyName: z.string().min(2).max(120),
  highlightedSkills: z.array(z.string().min(1)).max(20).default([]),
  achievementSummary: z.string().max(1000).optional(),
  tone: z.enum(['professional', 'enthusiastic', 'concise']).optional(),
});

export const learningRoadmapSchema = z.object({
  missingSkills: z.array(z.string().min(1)).min(1).max(20),
  weeklyHours: z.number().int().min(2).max(40).optional(),
});

export const interviewReadinessSchema = z.object({
  skillReadinessPct: z.number().min(0).max(100),
  practiceClarityScores: z.array(z.number().min(0).max(100)).max(50).default([]),
  applicationsCount: z.number().int().min(0).max(500).optional(),
});
