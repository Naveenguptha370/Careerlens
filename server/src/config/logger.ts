const REDACT_KEYS = new Set(['password', 'passwordHash', 'token', 'accessToken', 'refreshToken', 'authorization', 'apiKey']);

function sanitize(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(sanitize);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = REDACT_KEYS.has(k) ? '[REDACTED]' : sanitize(v);
  }
  return out;
}

export const logger = {
  info(message: string, meta?: unknown) {
    if (process.env.NODE_ENV === 'test') return;
    console.log(JSON.stringify({ level: 'info', ts: new Date().toISOString(), message, ...(meta ? { meta: sanitize(meta) } : {}) }));
  },
  warn(message: string, meta?: unknown) {
    if (process.env.NODE_ENV === 'test') return;
    console.warn(JSON.stringify({ level: 'warn', ts: new Date().toISOString(), message, ...(meta ? { meta: sanitize(meta) } : {}) }));
  },
  error(message: string, meta?: unknown) {
    console.error(JSON.stringify({ level: 'error', ts: new Date().toISOString(), message, ...(meta ? { meta: sanitize(meta) } : {}) }));
  },
};
