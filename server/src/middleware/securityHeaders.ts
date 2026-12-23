import { NextFunction, Request, Response } from 'express';

/**
 * Apply defense-in-depth HTTP security headers and prevent caching on auth endpoints.
 */
export function additionalSecurityHeaders(req: Request, res: Response, next: NextFunction) {
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.path.startsWith('/api/auth')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
  }
  next();
}
