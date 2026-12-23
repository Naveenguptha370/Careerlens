import crypto from 'node:crypto';

/**
 * Hash a refresh token or device identifier using SHA-256 for safe database lookup/auditing.
 */
export function hashTokenFingerprint(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}
