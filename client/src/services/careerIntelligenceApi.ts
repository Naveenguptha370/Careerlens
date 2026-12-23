import { api } from './api';

export interface SkillGapResult {
  readinessPct: number;
  matchedSkills: string[];
  missingRequiredSkills: string[];
  missingOptionalSkills: string[];
  recommendedOrder: string[];
}

export interface CoverLetterResult {
  subject: string;
  body: string;
  wordCount: number;
}

export interface LearningRoadmapResult {
  weeklyHours: number;
  totalEstimatedHours: number;
  totalWeeks: number;
  steps: Array<{
    phase: number;
    skill: string;
    estimatedHours: number;
    targetWeekStart: number;
    targetWeekEnd: number;
    milestone: string;
  }>;
}

export const careerIntelligenceApi = {
  computeSkillGap: (
    userSkills: string[],
    requirements: Array<{ name: string; weight?: number; required?: boolean }>
  ) => api.post<SkillGapResult>('/career-intelligence/skill-gap', { userSkills, requirements }),

  generateCoverLetter: (payload: {
    candidateName: string;
    targetRole: string;
    companyName: string;
    highlightedSkills: string[];
    achievementSummary?: string;
    tone?: 'professional' | 'enthusiastic' | 'concise';
  }) => api.post<CoverLetterResult>('/career-intelligence/cover-letter', payload),

  buildLearningRoadmap: (missingSkills: string[], weeklyHours = 8) =>
    api.post<LearningRoadmapResult>('/career-intelligence/learning-roadmap', { missingSkills, weeklyHours }),
};
