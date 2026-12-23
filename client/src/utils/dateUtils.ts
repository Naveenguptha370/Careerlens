/**
 * Check whether an ISO date falls within the last N days from reference date.
 */
export function isWithinDays(isoDate: string | Date, days: number, now: Date = new Date()): boolean {
  const dt = isoDate instanceof Date ? isoDate : new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return false;
  const diffMs = now.getTime() - dt.getTime();
  return diffMs >= 0 && diffMs <= days * 86_400_000;
}

/**
 * Format duration in minutes into a human-readable string (e.g. "1h 15m").
 */
export function formatDurationMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Sort items descending by an ISO timestamp property without mutating the input array.
 */
export function sortByDateDesc<T>(items: T[], selector: (item: T) => string | Date): T[] {
  return [...items].sort(
    (a, b) => new Date(selector(b)).getTime() - new Date(selector(a)).getTime()
  );
}
