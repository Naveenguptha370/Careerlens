import { describe, it, expect } from 'vitest';
import { getRuntimeReadiness } from '../../server/src/utils/envCheck.js';
import { resolveRateLimitKey } from '../../server/src/utils/rateLimitKey.js';

describe('Wave 7 Runtime & Rate-Limit Key Helpers', () => {
  it('returns safe runtime readiness diagnostics', () => {
    const info = getRuntimeReadiness();
    expect(info.nodeVersion).toMatch(/^v\d+/);
    expect(['openai-live', 'deterministic-demo']).toContain(info.aiMode);
    expect(info.databaseConfigured).toBe(true);
  });

  it('prefers authenticated userId over IP for rate-limit key', () => {
    const fakeReqAuth = {
      user: { id: 'usr_123' },
      header: () => undefined,
      ip: '127.0.0.1',
    } as unknown as Parameters<typeof resolveRateLimitKey>[0];
    expect(resolveRateLimitKey(fakeReqAuth)).toBe('user:usr_123');

    const fakeReqAnon = {
      header: (h: string) => (h === 'x-forwarded-for' ? '203.0.113.5, 10.0.0.1' : undefined),
      ip: '127.0.0.1',
    } as unknown as Parameters<typeof resolveRateLimitKey>[0];
    expect(resolveRateLimitKey(fakeReqAnon)).toBe('ip:203.0.113.5');
  });
});
