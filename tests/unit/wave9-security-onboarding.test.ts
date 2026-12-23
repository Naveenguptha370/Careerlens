import { describe, it, expect } from 'vitest';
import { maskEmail, redactSecrets } from '../../server/src/utils/maskSensitive.js';
import { evaluateJobSeekerOnboarding } from '../../server/src/services/careerChecklist.service.js';
import { computeSkillDemandFrequency } from '../../server/src/services/skillDemand.service.js';

describe('Wave 9 Security, Onboarding & Skill Demand', () => {
  it('masks emails and redacts secret keys for logging', () => {
    expect(maskEmail('alex.rivera@example.com')).toBe('al***@example.com');
    expect(redactSecrets({ email: 'a@b.com', password: 'secret', accessToken: 'jwt' })).toEqual({
      email: 'a@b.com',
      password: '[REDACTED]',
      accessToken: '[REDACTED]',
    });
  });

  it('evaluates job seeker onboarding checklist progress', () => {
    const status = evaluateJobSeekerOnboarding({
      hasProfileTargetRole: true,
      resumeCount: 1,
      skillCount: 5,
      applicationCount: 0,
      mockInterviewCount: 0,
    });
    expect(status.completionPct).toBe(60);
    expect(status.pendingSteps).toHaveLength(2);
  });

  it('ranks skill demand frequency across job postings', () => {
    const demand = computeSkillDemandFrequency([
      { requiredSkills: ['ts', 'React', 'TypeScript'] },
      { requiredSkills: ['TypeScript', 'Node.js'] },
      { requiredSkills: ['React', 'Docker'] },
    ]);
    expect(demand[0]).toEqual({ skill: 'React', demandCount: 2 });
    expect(demand[1]).toEqual({ skill: 'TypeScript', demandCount: 2 });
  });
});
