import { describe, it, expect } from 'vitest';
import { buildPaginationMeta, parseSortParams } from '../../server/src/utils/pagination.js';
import {
  normalizeSkillName,
  sanitizeSearchQuery,
  stripHtmlTags,
  truncateText,
} from '../../server/src/utils/textSanitizer.js';
import { normalizeAnnualCompensation, parseSalaryRange } from '../../server/src/utils/salaryParser.js';
import { bucketByDay, resolveAnalyticsWindow } from '../../server/src/utils/dateRange.js';
import { computeSkillGapMatrix } from '../../server/src/services/skillGap.service.js';
import { rankJobRecommendations } from '../../server/src/services/jobRecommendation.service.js';
import { computeFunnelConversion } from '../../server/src/services/applicationMetrics.service.js';

describe('Wave 1 Backend Utilities & Domain Services', () => {
  it('builds pagination metadata and whitelists sort params', () => {
    expect(buildPaginationMeta(45, 2, 20)).toEqual({
      page: 2,
      limit: 20,
      total: 45,
      totalPages: 3,
    });
    expect(parseSortParams({ sortBy: 'passwordHash', sortOrder: 'ASC' }, ['createdAt', 'title'])).toEqual({
      sortBy: 'createdAt',
      sortOrder: 'asc',
    });
  });

  it('sanitizes search queries, normalizes skills, and truncates text', () => {
    expect(sanitizeSearchQuery('  react\n\tdeveloper  ')).toBe('react developer');
    expect(normalizeSkillName('ts')).toBe('TypeScript');
    expect(normalizeSkillName('k8s')).toBe('Kubernetes');
    expect(stripHtmlTags('<p>Hello <b>World</b></p>')).toBe('Hello World');
    expect(truncateText('Senior full stack engineer building scalable apps', 24)).toContain('…');
  });

  it('parses annual and hourly salary ranges accurately', () => {
    expect(normalizeAnnualCompensation(50, 'HOUR')).toBe(104000);
    expect(parseSalaryRange('$120k - $150k')).toEqual({
      minAnnualUsd: 120000,
      maxAnnualUsd: 150000,
      currency: 'USD',
    });
    expect(parseSalaryRange('$60/hr')).toEqual({
      minAnnualUsd: 124800,
      maxAnnualUsd: 124800,
      currency: 'USD',
    });
  });

  it('resolves analytics windows and buckets timestamps by day', () => {
    const now = new Date('2026-12-23T12:00:00Z');
    const win = resolveAnalyticsWindow('7d', undefined, undefined, now);
    expect(win.days).toBe(7);
    const buckets = bucketByDay(['2026-12-21T10:00:00Z', '2026-12-21T18:00:00Z', '2026-12-22T09:00:00Z']);
    expect(buckets).toEqual({ '2026-12-21': 2, '2026-12-22': 1 });
  });

  it('computes weighted skill gap matrix', () => {
    const report = computeSkillGapMatrix(
      ['ts', 'React'],
      [
        { name: 'TypeScript', weight: 3, required: true },
        { name: 'Docker', weight: 2, required: true },
        { name: 'GraphQL', weight: 1, required: false },
      ]
    );
    expect(report.readinessPct).toBe(50);
    expect(report.matchedSkills).toEqual(['TypeScript']);
    expect(report.missingRequiredSkills).toEqual(['Docker']);
    expect(report.recommendedOrder).toEqual(['Docker', 'GraphQL']);
  });

  it('ranks job recommendations by skill overlap and location fit', () => {
    const ranked = rankJobRecommendations(
      { skills: ['TypeScript', 'React', 'Node.js'], preferredLocations: ['Remote'], remoteOnly: true },
      [
        {
          id: 'j1',
          title: 'Frontend Engineer',
          company: 'Alpha',
          isRemote: true,
          requiredSkills: ['TypeScript', 'React'],
        },
        {
          id: 'j2',
          title: 'Platform Engineer',
          company: 'Beta',
          location: 'Austin, TX',
          isRemote: false,
          requiredSkills: ['Go', 'Kubernetes'],
        },
      ]
    );
    expect(ranked[0].jobId).toBe('j1');
    expect(ranked[0].score).toBe(100);
    expect(ranked[1].score).toBe(0);
  });

  it('computes application funnel conversion metrics', () => {
    const summary = computeFunnelConversion([
      { status: 'SAVED' },
      { status: 'APPLIED', appliedAt: '2026-12-01T00:00:00Z' },
      { status: 'INTERVIEW', appliedAt: '2026-12-01T00:00:00Z', respondedAt: '2026-12-05T00:00:00Z' },
      { status: 'OFFER', appliedAt: '2026-12-01T00:00:00Z', respondedAt: '2026-12-03T00:00:00Z' },
    ]);
    expect(summary.totalApplications).toBe(4);
    expect(summary.interviewRatePct).toBe(67);
    expect(summary.offerRatePct).toBe(33);
    expect(summary.avgResponseDays).toBe(3);
  });
});
