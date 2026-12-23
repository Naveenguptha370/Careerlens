const SENSITIVE_KEYS = new Set(['password', 'passwordhash', 'token', 'refreshtoken', 'accesstoken', 'secret', 'apikey']);

/**
 * Mask an email address for safe audit logging (e.g. "al***@example.com").
 */
export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 1) return '***';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx);
  return `${local.slice(0, 2)}***${domain}`;
}

/**
 * Shallow-redact sensitive keys from a plain object before logging.
 */
export function redactSecrets<T extends Record<string, unknown>>(payload: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    out[k] = SENSITIVE_KEYS.has(k.toLowerCase()) ? '[REDACTED]' : v;
  }
  return out;
}
