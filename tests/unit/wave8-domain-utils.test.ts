import { describe, it, expect } from 'vitest';
import { scoreStructuredAnswer } from '../../server/src/services/interviewScoringRubric.service.js';
import { splitResumeIntoSections } from '../../server/src/services/resumeSectionExtractor.service.js';
import { computeLearningGoalProgress } from '../../server/src/services/goalProgress.service.js';
import { buildExportFileName, slugifyTitle } from '../../server/src/utils/slugify.js';
import { retryWithBackoff } from '../../server/src/utils/retryBackoff.js';

describe('Wave 8 Domain Services & Utilities', () => {
  it('scores structured interview answers against topics and STAR cues', () => {
    const res = scoreStructuredAnswer(
      'In a high-latency situation, I profiled PostgreSQL queries and implemented Redis caching, improving latency by 55%.',
      ['PostgreSQL', 'Redis', 'Observability']
    );
    expect(res.hasStarStructure).toBe(true);
    expect(res.coveredTopics).toEqual(['PostgreSQL', 'Redis']);
    expect(res.missingTopics).toEqual(['Observability']);
  });

  it('splits raw resume text into canonical sections', () => {
    const sections = splitResumeIntoSections(`
Summary
Full-stack engineer
Skills
TypeScript, React
Experience
Built CareerLens
Education
B.Tech CS
    `);
    expect(sections.summary).toEqual(['Full-stack engineer']);
    expect(sections.skills).toEqual(['TypeScript, React']);
    expect(sections.education).toEqual(['B.Tech CS']);
  });

  it('computes learning goal portfolio progress and overdue count', () => {
    const now = new Date('2026-12-23T00:00:00Z');
    const summary = computeLearningGoalProgress(
      [
        { id: '1', title: 'Docker', progressPct: 100, completed: true },
        { id: '2', title: 'K8s', progressPct: 40, targetDate: '2026-12-10T00:00:00Z' },
      ],
      now
    );
    expect(summary.completedGoals).toBe(1);
    expect(summary.overdueGoals).toBe(1);
    expect(summary.averageProgressPct).toBe(70);
  });

  it('slugifies titles and builds safe export filenames', () => {
    expect(slugifyTitle('Senior Full-Stack Engineer!')).toBe('senior-full-stack-engineer');
    expect(buildExportFileName('My Applications', 'csv', new Date('2026-12-23T00:00:00Z'))).toBe(
      'my-applications-2026-12-23.csv'
    );
  });

  it('retries transient failures via retryWithBackoff', async () => {
    let calls = 0;
    const result = await retryWithBackoff(async () => {
      calls += 1;
      if (calls < 2) throw new Error('Transient');
      return 'ok';
    }, 3, 5);
    expect(result).toBe('ok');
    expect(calls).toBe(2);
  });
});
