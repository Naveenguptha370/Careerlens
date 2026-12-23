export type SeniorityLevel = 'ENTRY' | 'MID' | 'SENIOR' | 'STAFF';

/**
 * Estimate years of experience from resume text using explicit "X years" mentions or year ranges.
 */
export function extractYearsOfExperience(resumeText: string): number {
  if (!resumeText.trim()) return 0;

  const explicitMatches = [...resumeText.matchAll(/(\d{1,2})\+?\s*(?:years|yrs)\s+(?:of\s+)?experience/gi)];
  if (explicitMatches.length > 0) {
    const maxExplicit = Math.max(...explicitMatches.map((m) => Number(m[1])));
    if (Number.isFinite(maxExplicit)) return Math.min(40, maxExplicit);
  }

  const rangeMatches = [...resumeText.matchAll(/\b(20\d{2}|19\d{2})\s*[-–]\s*(20\d{2}|present|current)\b/gi)];
  if (rangeMatches.length > 0) {
    const currentYear = new Date().getUTCFullYear();
    let total = 0;
    for (const m of rangeMatches) {
      const start = Number(m[1]);
      const end = /present|current/i.test(m[2]) ? currentYear : Number(m[2]);
      if (end >= start && end <= currentYear + 1) {
        total += end - start;
      }
    }
    return Math.min(40, total);
  }

  return 0;
}

/**
 * Classify candidate seniority from experience years and job title keywords.
 */
export function detectSeniorityLevel(years: number, title = ''): SeniorityLevel {
  const lower = title.toLowerCase();
  if (/\b(staff|principal|architect|director|vp)\b/.test(lower) || years >= 9) return 'STAFF';
  if (/\b(senior|sr\.?|lead)\b/.test(lower) || years >= 5) return 'SENIOR';
  if (years >= 2) return 'MID';
  return 'ENTRY';
}
