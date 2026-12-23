/**
 * Validate whether a string is a well-formed http(s) URL.
 */
export function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Extract a clean hostname (without www.) from a URL string.
 */
export function extractDomainName(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return null;
  }
}
