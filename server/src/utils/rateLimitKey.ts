import { Request } from 'express';

/**
 * Derive a deterministic rate-limit key preferring authenticated userId over client IP.
 */
export function resolveRateLimitKey(req: Request): string {
  const userId = req.user?.id;
  if (userId) return `user:${userId}`;
  const forwarded = req.header('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || req.ip || 'unknown';
  return `ip:${ip}`;
}
