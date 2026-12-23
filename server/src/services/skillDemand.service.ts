import { normalizeSkillName } from '../utils/textSanitizer.js';

export interface SkillDemandEntry {
  skill: string;
  demandCount: number;
}

/**
 * Rank most-requested skills across a collection of job descriptions.
 */
export function computeSkillDemandFrequency(
  jobs: Array<{ requiredSkills: string[] }>,
  limit = 15
): SkillDemandEntry[] {
  const counts = new Map<string, { label: string; count: number }>();

  for (const job of jobs) {
    const seenInJob = new Set<string>();
    for (const raw of job.requiredSkills) {
      const canonical = normalizeSkillName(raw);
      if (!canonical) continue;
      const key = canonical.toLowerCase();
      if (seenInJob.has(key)) continue;
      seenInJob.add(key);

      const entry = counts.get(key);
      if (entry) {
        entry.count += 1;
      } else {
        counts.set(key, { label: canonical, count: 1 });
      }
    }
  }

  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, Math.max(1, limit))
    .map((v) => ({ skill: v.label, demandCount: v.count }));
}
