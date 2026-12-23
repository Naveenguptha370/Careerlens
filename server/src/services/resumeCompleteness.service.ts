export interface ParsedResumeSnapshot {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  skills: string[];
  experience: string[];
  education: string[];
  projects?: string[];
}

export interface ResumeCompletenessCheck {
  score: number;
  passedChecks: string[];
  missingChecks: string[];
  hasQuantifiedImpact: boolean;
}

/**
 * Evaluate structural completeness and impact signals of a parsed resume.
 */
export function evaluateResumeCompleteness(
  parsed: ParsedResumeSnapshot,
  rawText = ''
): ResumeCompletenessCheck {
  const passedChecks: string[] = [];
  const missingChecks: string[] = [];

  const checks: Array<{ label: string; ok: boolean }> = [
    { label: 'Candidate name present', ok: Boolean(parsed.name && parsed.name.trim().length > 1) },
    { label: 'Email address present', ok: Boolean(parsed.email && parsed.email.includes('@')) },
    { label: 'Phone number present', ok: Boolean(parsed.phone && parsed.phone.trim().length >= 7) },
    { label: 'At least 5 skills listed', ok: parsed.skills.length >= 5 },
    { label: 'Work experience section populated', ok: parsed.experience.length >= 1 },
    { label: 'Education section populated', ok: parsed.education.length >= 1 },
  ];

  const hasQuantifiedImpact = /\b\d+(?:\.\d+)?%|\$\d+|\b\d{2,}\+?\s*(?:users|requests|ms|days|hours)\b/i.test(
    rawText || parsed.experience.join(' ')
  );
  checks.push({ label: 'Quantified impact metrics included', ok: hasQuantifiedImpact });

  for (const c of checks) {
    if (c.ok) passedChecks.push(c.label);
    else missingChecks.push(c.label);
  }

  const score = Math.round((passedChecks.length / checks.length) * 100);
  return {
    score,
    passedChecks,
    missingChecks,
    hasQuantifiedImpact,
  };
}
