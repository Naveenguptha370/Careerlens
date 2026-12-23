export type AnalyticsPreset = '7d' | '30d' | '90d' | '365d';

export interface DateWindow {
  start: Date;
  end: Date;
  days: number;
}

const PRESET_DAYS: Record<AnalyticsPreset, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
  '365d': 365,
};

/**
 * Resolve a bounded UTC date window from a preset or explicit ISO date strings.
 */
export function resolveAnalyticsWindow(
  preset: AnalyticsPreset = '30d',
  fromIso?: string,
  toIso?: string,
  now: Date = new Date()
): DateWindow {
  const end = toIso ? new Date(toIso) : new Date(now);
  if (Number.isNaN(end.getTime())) {
    return resolveAnalyticsWindow(preset, undefined, undefined, now);
  }

  if (fromIso) {
    const start = new Date(fromIso);
    if (!Number.isNaN(start.getTime()) && start <= end) {
      const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86_400_000));
      return { start, end, days };
    }
  }

  const days = PRESET_DAYS[preset] ?? 30;
  const start = new Date(end.getTime() - days * 86_400_000);
  return { start, end, days };
}

/**
 * Group timestamps into YYYY-MM-DD day buckets for chart rendering.
 */
export function bucketByDay(timestamps: Array<Date | string>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const ts of timestamps) {
    const d = ts instanceof Date ? ts : new Date(ts);
    if (Number.isNaN(d.getTime())) continue;
    const key = d.toISOString().slice(0, 10);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}
