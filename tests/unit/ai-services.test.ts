import { describe, it, expect } from 'vitest';
import { extractStructuredResume } from '../../server/src/services/resumeParser.service.js';
import { analyzeResumeContent } from '../../server/src/ai/resumeScoring.service.js';
import { matchResumeToJob } from '../../server/src/ai/jobMatching.service.js';
import {
  generateInterviewQuestions,
  reviewInterviewAnswer,
} from '../../server/src/ai/interviewGenerator.service.js';

describe('Resume Parser & AI Services (Deterministic Demo Mode)', () => {
  const sampleResume = `
Alex Rivera
alex.rivera@example.com
+1 555-123-4567

Summary
Full-stack software engineer with experience in TypeScript, React, Node.js, and SQLite databases.

Skills
TypeScript, React, Node.js, Express, SQL, Prisma, Git, REST API

Experience
Built customer-facing analytics dashboards serving 10,000+ users and reduced latency by 35%.
Designed REST APIs with automated tests and CI/CD pipelines.

Projects
CareerLens SaaS platform built with React, Express, and Prisma ORM.

Education
B.Tech in Computer Science
  `.trim();

  it('extracts contact info, skills, and sections from raw resume text', () => {
    const parsed = extractStructuredResume(sampleResume);
    expect(parsed.name).toBe('Alex Rivera');
    expect(parsed.email).toBe('alex.rivera@example.com');
    expect(parsed.skills).toContain('TypeScript');
    expect(parsed.skills).toContain('React');
    expect(parsed.skills).toContain('Node.js');
    expect(parsed.education.length).toBeGreaterThan(0);
    expect(parsed.experience.length).toBeGreaterThan(0);
  });

  it('returns structured resume analysis with honest disclaimer', async () => {
    const parsed = extractStructuredResume(sampleResume);
    const result = await analyzeResumeContent(sampleResume, parsed);
    expect(result.data.overallScore).toBeGreaterThan(0);
    expect(result.data.overallScore).toBeLessThanOrEqual(100);
    expect(result.disclaimer.toLowerCase()).toContain('not an actual employer ats score');
  });

  it('matches resume skills against a job description and identifies gaps', async () => {
    const parsed = extractStructuredResume(sampleResume);
    const result = await matchResumeToJob({
      resumeText: sampleResume,
      parsedResume: parsed,
      jobTitle: 'Full-Stack Engineer',
      company: 'TestCorp',
      jobDescription: 'Seeking TypeScript, React, Node.js, Docker, and AWS experience.',
      requiredSkills: ['TypeScript', 'React', 'Docker'],
      preferredSkills: ['AWS'],
    });
    expect(result.data.matchedSkills).toContain('TypeScript');
    expect(result.data.missingSkills).toContain('Docker');
    expect(result.data.missingSkills).toContain('AWS');
    expect(result.disclaimer.toLowerCase()).toContain('does not guarantee');
  });

  it('generates bounded interview questions in deterministic demo mode', async () => {
    const res = await generateInterviewQuestions({
      role: 'Backend Engineer',
      company: 'Acme Labs',
      type: 'MIXED',
      count: 4,
    });
    expect(res.isDemoMode).toBe(true);
    expect(res.questions).toHaveLength(4);
    expect(res.questions[0].question).toContain('Backend Engineer');
    for (const q of res.questions) {
      expect(q.sampleGuidance.length).toBeGreaterThan(0);
    }

    const clamped = await generateInterviewQuestions({
      role: 'Backend Engineer',
      type: 'TECHNICAL',
      count: 1,
    });
    expect(clamped.questions.length).toBeGreaterThanOrEqual(3);
  });

  it('reviews practice interview answers and rewards measurable detail', async () => {
    const shortRes = await reviewInterviewAnswer({
      question: 'Describe a production latency fix.',
      category: 'TECHNICAL',
      answerText: 'I checked logs and added an index.',
    });
    const detailedRes = await reviewInterviewAnswer({
      question: 'Describe a production latency fix.',
      category: 'TECHNICAL',
      answerText:
        'I profiled the slow PostgreSQL query using EXPLAIN ANALYZE, added a composite index on user_id and created_at, and reduced p95 API latency by 65% across 12,000 daily requests.',
    });

    expect(shortRes.isDemoMode).toBe(true);
    expect(detailedRes.isDemoMode).toBe(true);
    expect(detailedRes.clarityScore).toBeGreaterThan(shortRes.clarityScore);
    expect(detailedRes.clarityScore).toBeLessThanOrEqual(100);
    expect(detailedRes.improvements.length).toBeGreaterThan(0);
  });
});
