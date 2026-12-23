export interface VelocitySummary {
  totalInWindow: number;
  weeklyAverage: number;
  weeklyBuckets: number[];
}

/**
 * Compute weekly application submission velocity over the last N weeks.
 */
export function computeWeeklyApplicationVelocity(
  appliedDates: Array<Date | string>,
  weeks = 4,
  now: Date = new Date()
): VelocitySummary {
  const safeWeeks = Math.min(26, Math.max(1, weeks));
  const buckets = new Array<number>(safeWeeks).fill(0);
  const nowMs = now.getTime();
  const weekMs = 7 * 86_400_000;

  for (const raw of appliedDates) {
    const dt = raw instanceof Date ? raw : new Date(raw);
    if (Number.isNaN(dt.getTime())) continue;
    const diffMs = nowMs - dt.getTime();
    if (diffMs < 0) continue;
    const weekAgo = Math.floor(diffMs / weekMs);
    if (weekAgo < safeWeeks) {
      const idx = safeWeeks - 1 - weekAgo;
      buckets[idx] += 1;
    }
  }

  const totalInWindow = buckets.reduce((a, b) => a + b, 0);
  const weeklyAverage = Number((totalInWindow / safeWeeks).toFixed(2));
  return { totalInWindow, weeklyAverage, weeklyBuckets: buckets };
}
