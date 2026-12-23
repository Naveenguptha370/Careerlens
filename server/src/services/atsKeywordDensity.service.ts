import { normalizeSkillName } from '../utils/textSanitizer.js';

export interface KeywordFrequencyItem {
  keyword: string;
  count: number;
  densityPct: number;
}

export interface KeywordDensityReport {
  totalWords: number;
  matchedKeywords: KeywordFrequencyItem[];
  missingKeywords: string[];
  coveragePct: number;
}

/**
 * Measure target keyword occurrences and density across a resume text.
 */
export function analyzeKeywordDensity(resumeText: string, targetKeywords: string[]): KeywordDensityReport {
  const words = resumeText.trim().split(/\s+/).filter(Boolean);
  const totalWords = words.length;
  const lowerText = resumeText.toLowerCase();

  const seen = new Set<string>();
  const matchedKeywords: KeywordFrequencyItem[] = [];
  const missingKeywords: string[] = [];

  for (const raw of targetKeywords) {
    const keyword = normalizeSkillName(raw);
    if (!keyword || seen.has(keyword.toLowerCase())) continue;
    seen.add(keyword.toLowerCase());

    const escaped = keyword.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'gi');
    const count = [...lowerText.matchAll(regex)].length;

    if (count > 0) {
      const densityPct = totalWords > 0 ? Number(((count / totalWords) * 100).toFixed(2)) : 0;
      matchedKeywords.push({ keyword, count, densityPct });
    } else {
      missingKeywords.push(keyword);
    }
  }

  const totalUnique = matchedKeywords.length + missingKeywords.length;
  const coveragePct = totalUnique === 0 ? 100 : Math.round((matchedKeywords.length / totalUnique) * 100);

  return {
    totalWords,
    matchedKeywords,
    missingKeywords,
    coveragePct,
  };
}
