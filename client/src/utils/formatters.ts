/**
 * Format an annual USD salary figure cleanly (e.g. $125,000 or $125k).
 */
export function formatSalaryCurrency(amount: number | null | undefined, compact = false): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return 'Not specified';
  if (compact && amount >= 1000) {
    return `$${Math.round(amount / 1000)}k`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format byte sizes into human-readable KB/MB strings.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Format a percentage score bounded to 0-100%.
 */
export function formatMatchPercentage(score: number | null | undefined): string {
  if (score === null || score === undefined || !Number.isFinite(score)) return '0%';
  return `${Math.min(100, Math.max(0, Math.round(score)))}%`;
}

/**
 * Format an ISO timestamp into a concise relative label (Today, Xd ago, or short date).
 */
export function formatRelativeDate(isoDate: string | Date, now: Date = new Date()): string {
  const dt = isoDate instanceof Date ? isoDate : new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return 'Unknown';
  const diffDays = Math.floor((now.getTime() - dt.getTime()) / 86_400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
