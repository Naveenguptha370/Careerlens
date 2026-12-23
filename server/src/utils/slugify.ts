/**
 * Convert arbitrary text into a URL/filename-safe lowercase slug.
 */
export function slugifyTitle(input: string, maxLength = 64): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength);
}

/**
 * Build a deterministic, safe export filename with UTC date stamp.
 */
export function buildExportFileName(prefix: string, extension = 'csv', now: Date = new Date()): string {
  const safePrefix = slugifyTitle(prefix) || 'export';
  const datePart = now.toISOString().slice(0, 10);
  const cleanExt = extension.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'txt';
  return `${safePrefix}-${datePart}.${cleanExt}`;
}
