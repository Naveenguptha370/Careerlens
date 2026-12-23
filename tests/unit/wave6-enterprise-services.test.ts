import { describe, it, expect } from 'vitest';
import { classifySkillPortfolio } from '../../server/src/services/skillTaxonomy.service.js';
import { compareResumeVersions } from '../../server/src/services/resumeComparison.service.js';
import { buildInterviewCadence } from '../../server/src/services/interviewCadence.service.js';
import { compareJobOffers } from '../../server/src/services/offerComparison.service.js';
import { summarizeSecurityAudit } from '../../server/src/services/auditSummary.service.js';
import { hashTokenFingerprint } from '../../server/src/utils/tokenFingerprint.js';
import { withTimeout } from '../../server/src/utils/queryTimeout.js';

describe('Wave 6 Enterprise Services & Utilities', () => {
  it('classifies skill portfolio across engineering categories', () => {
    const res = classifySkillPortfolio(['ts', 'React', 'Node.js', 'PostgreSQL', 'Docker', 'Vitest']);
    expect(res.coveredCategories).toBe(5);
    expect(res.byCategory.FRONTEND).toContain('TypeScript');
  });

  it('diffs resume versions for added/removed skills and word delta', () => {
    const diff = compareResumeVersions(
      { text: 'Software developer with React', skills: ['React', 'JavaScript'] },
      { text: 'Senior software developer with React and Docker', skills: ['React', 'Docker'] }
    );
    expect(diff.addedSkills).toEqual(['Docker']);
    expect(diff.removedSkills).toEqual(['JavaScript']);
    expect(diff.wordCountDelta).toBe(3);
  });

  it('builds spaced interview practice cadence', () => {
    const now = new Date('2026-12-23T00:00:00Z');
    const plan = buildInterviewCadence('2026-12-29T00:00:00Z', ['SCENARIO', 'TECHNICAL'], now);
    expect(plan.daysUntilInterview).toBe(6);
    expect(plan.recommendedSessions).toBe(3);
  });

  it('ranks job offers by total annual compensation and remote savings', () => {
    const ranked = compareJobOffers([
      { id: 'o1', company: 'Alpha', baseSalaryUsd: 130000, annualBonusUsd: 10000, isRemote: false },
      { id: 'o2', company: 'Beta', baseSalaryUsd: 128000, annualBonusUsd: 10000, isRemote: true },
    ]);
    expect(ranked[0].id).toBe('o2');
    expect(ranked[0].effectiveValueUsd).toBe(142000);
  });

  it('summarizes security audit events and hashes token fingerprints', () => {
    const summary = summarizeSecurityAudit([
      { action: 'LOGIN', actorRole: 'JOB_SEEKER', success: false },
      { action: 'LOGIN', actorRole: 'JOB_SEEKER', success: false },
      { action: 'LOGIN', actorRole: 'JOB_SEEKER', success: false },
    ]);
    expect(summary.riskLevel).toBe('MEDIUM');
    expect(hashTokenFingerprint('sample-token')).toHaveLength(64);
  });

  it('resolves fast promises and rejects timed-out promises via withTimeout', async () => {
    await expect(withTimeout(Promise.resolve(42), 200)).resolves.toBe(42);
    await expect(
      withTimeout(new Promise((resolve) => setTimeout(resolve, 100)), 10, 'SlowQuery')
    ).rejects.toThrow('SlowQuery timed out');
  });
});
