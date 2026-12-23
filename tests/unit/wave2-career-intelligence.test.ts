import { describe, it, expect } from 'vitest';
import { analyzeKeywordDensity } from '../../server/src/services/atsKeywordDensity.service.js';
import { generateCoverLetterDraft } from '../../server/src/services/coverLetterTemplate.service.js';
import { evaluateResumeCompleteness } from '../../server/src/services/resumeCompleteness.service.js';
import { buildLearningRoadmap } from '../../server/src/services/learningRoadmap.service.js';
import { calculateInterviewReadiness } from '../../server/src/services/interviewReadiness.service.js';
import { deduplicateJobPostings } from '../../server/src/services/jobDeduplication.service.js';
import { escapeCsvCell, exportApplicationsToCsv } from '../../server/src/services/csvExport.service.js';

describe('Wave 2 Career Intelligence Services', () => {
  it('analyzes ATS keyword density and identifies missing keywords', () => {
    const report = analyzeKeywordDensity(
      'Built TypeScript and React applications with TypeScript testing and Node.js APIs.',
      ['TypeScript', 'React', 'Docker']
    );
    expect(report.coveragePct).toBe(67);
    expect(report.missingKeywords).toEqual(['Docker']);
    expect(report.matchedKeywords.find((k) => k.keyword === 'TypeScript')?.count).toBe(2);
  });

  it('generates structured cover letter drafts', () => {
    const draft = generateCoverLetterDraft({
      candidateName: 'Alex Rivera',
      targetRole: 'Senior Frontend Engineer',
      companyName: 'Acme Corp',
      highlightedSkills: ['React', 'TypeScript', 'GraphQL'],
      tone: 'enthusiastic',
    });
    expect(draft.subject).toContain('Alex Rivera');
    expect(draft.body).toContain('Acme Corp');
    expect(draft.wordCount).toBeGreaterThan(30);
  });

  it('evaluates resume completeness and quantified impact', () => {
    const check = evaluateResumeCompleteness(
      {
        name: 'Alex Rivera',
        email: 'alex@example.com',
        phone: '555-123-4567',
        skills: ['TS', 'React', 'Node', 'SQL', 'Git'],
        experience: ['Reduced API latency by 40% across 10,000+ users'],
        education: ['B.S. Computer Science'],
      },
      ''
    );
    expect(check.score).toBe(100);
    expect(check.hasQuantifiedImpact).toBe(true);
  });

  it('builds a week-by-week learning roadmap', () => {
    const roadmap = buildLearningRoadmap(['Docker', 'Kubernetes', 'Terraform'], 10);
    expect(roadmap.steps).toHaveLength(3);
    expect(roadmap.totalEstimatedHours).toBe(32);
    expect(roadmap.totalWeeks).toBe(4);
  });

  it('computes composite interview readiness index', () => {
    const summary = calculateInterviewReadiness(82, [78, 84, 80], 5);
    expect(summary.tier).toBe('READY');
    expect(summary.compositeScore).toBeGreaterThanOrEqual(75);
  });

  it('deduplicates normalized job postings', () => {
    const res = deduplicateJobPostings([
      { id: '1', company: 'Acme Corp', title: 'Backend Engineer', location: 'Remote' },
      { id: '2', company: 'acme corp!', title: 'Backend Engineer', location: 'remote' },
      { id: '3', company: 'Beta Inc', title: 'Backend Engineer', location: 'NYC' },
    ]);
    expect(res.unique).toHaveLength(2);
    expect(res.duplicates.map((d) => d.id)).toEqual(['2']);
  });

  it('exports applications to CSV with formula injection protection', () => {
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()");
    const csv = exportApplicationsToCsv([
      { id: 'app-1', company: '=EvilCorp', jobTitle: 'Engineer, Core', status: 'APPLIED' },
    ]);
    expect(csv).toContain("'=EvilCorp");
    expect(csv).toContain('"Engineer, Core"');
  });
});
