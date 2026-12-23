/**
 * Validate that an external URL uses http(s) and rejects dangerous schemes like javascript: or data:.
 */
export function isSafeExternalUrl(raw: string | null | undefined): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Normalize a profile URL by trimming whitespace and upgrading http:// to https:// when valid.
 */
export function normalizeProfileUrl(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!isSafeExternalUrl(withProtocol)) return null;
  const parsed = new URL(withProtocol);
  if (parsed.protocol === 'http:') {
    parsed.protocol = 'https:';
  }
  return parsed.toString().replace(/\/$/, '');
}
