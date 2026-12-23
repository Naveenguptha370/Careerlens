import { describe, it, expect } from 'vitest';
import { evaluatePasswordStrength } from '../../server/src/utils/passwordStrength.js';
import { validateUploadedResumeFile } from '../../server/src/utils/fileValidation.js';
import { isSafeExternalUrl, normalizeProfileUrl } from '../../server/src/utils/urlValidator.js';
import {
  detectSeniorityLevel,
  extractYearsOfExperience,
} from '../../server/src/services/experienceParser.service.js';
import { analyzeResumeBullets } from '../../server/src/services/bulletStrength.service.js';

describe('Wave 3 Security & Resume Parsing Utilities', () => {
  it('evaluates password strength and rejects weak passwords', () => {
    expect(evaluatePasswordStrength('abc').isAcceptable).toBe(false);
    const strong = evaluatePasswordStrength('CareerLens#2026!');
    expect(strong.isAcceptable).toBe(true);
    expect(strong.score).toBe(4);
  });

  it('validates uploaded resume file extension, MIME type, and size', () => {
    expect(validateUploadedResumeFile('resume.pdf', 'application/pdf', 2048).valid).toBe(true);
    expect(validateUploadedResumeFile('payload.exe', 'application/x-msdownload', 1024).valid).toBe(false);
    expect(validateUploadedResumeFile('empty.txt', 'text/plain', 0).valid).toBe(false);
  });

  it('validates safe external URLs and upgrades profile URLs to https', () => {
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeExternalUrl('https://github.com/careerlens')).toBe(true);
    expect(normalizeProfileUrl('http://linkedin.com/in/demo/')).toBe('https://linkedin.com/in/demo');
  });

  it('extracts years of experience and detects seniority level', () => {
    expect(extractYearsOfExperience('Software Engineer with 6+ years of experience in TypeScript.')).toBe(6);
    expect(detectSeniorityLevel(6, 'Senior Backend Engineer')).toBe('SENIOR');
    expect(detectSeniorityLevel(10, 'Staff Engineer')).toBe('STAFF');
    expect(detectSeniorityLevel(1, 'Junior Developer')).toBe('ENTRY');
  });

  it('scores resume bullet points for action verbs and metrics', () => {
    const res = analyzeResumeBullets([
      'Reduced p99 query latency by 45% across 20,000 daily active users via composite indexing.',
      'Helped with stuff',
    ]);
    expect(res.items[0].startsWithActionVerb).toBe(true);
    expect(res.items[0].hasMetric).toBe(true);
    expect(res.items[0].score).toBe(100);
    expect(res.items[1].score).toBeLessThan(50);
  });
});
