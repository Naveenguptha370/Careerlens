import { normalizeSkillName } from '../utils/textSanitizer.js';

export interface ResumeVersionDiff {
  addedSkills: string[];
  removedSkills: string[];
  unchangedSkills: string[];
  wordCountDelta: number;
}

/**
 * Compare two resume versions to highlight added/removed skills and length changes.
 */
export function compareResumeVersions(
  previous: { text: string; skills: string[] },
  current: { text: string; skills: string[] }
): ResumeVersionDiff {
  const prevMap = new Map<string, string>();
  for (const s of previous.skills) {
    const c = normalizeSkillName(s);
    if (c) prevMap.set(c.toLowerCase(), c);
  }

  const currMap = new Map<string, string>();
  for (const s of current.skills) {
    const c = normalizeSkillName(s);
    if (c) currMap.set(c.toLowerCase(), c);
  }

  const addedSkills: string[] = [];
  const unchangedSkills: string[] = [];
  const removedSkills: string[] = [];

  for (const [key, label] of currMap) {
    if (prevMap.has(key)) unchangedSkills.push(label);
    else addedSkills.push(label);
  }
  for (const [key, label] of prevMap) {
    if (!currMap.has(key)) removedSkills.push(label);
  }

  const prevWords = previous.text.trim().split(/\s+/).filter(Boolean).length;
  const currWords = current.text.trim().split(/\s+/).filter(Boolean).length;

  return {
    addedSkills,
    removedSkills,
    unchangedSkills,
    wordCountDelta: currWords - prevWords,
  };
}
