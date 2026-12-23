import { describe, it, expect } from 'vitest';
import {
  formatDurationMinutes,
  isWithinDays,
  sortByDateDesc,
} from '../../client/src/utils/dateUtils.js';
import { extractDomainName, isValidHttpUrl } from '../../client/src/utils/urlHelpers.js';

describe('Wave 7 Client Date & URL Utilities', () => {
  it('checks date windows, formats durations, and sorts descending', () => {
    const now = new Date('2026-12-23T12:00:00Z');
    expect(isWithinDays('2026-12-20T12:00:00Z', 7, now)).toBe(true);
    expect(isWithinDays('2026-11-01T12:00:00Z', 7, now)).toBe(false);
    expect(formatDurationMinutes(75)).toBe('1h 15m');
    const sorted = sortByDateDesc(
      [{ id: 'old', dt: '2026-12-01' }, { id: 'new', dt: '2026-12-20' }],
      (x) => x.dt
    );
    expect(sorted[0].id).toBe('new');
  });

  it('validates HTTP URLs and extracts hostnames cleanly', () => {
    expect(isValidHttpUrl('https://www.linkedin.com/in/demo')).toBe(true);
    expect(isValidHttpUrl('ftp://files.example.com')).toBe(false);
    expect(extractDomainName('https://www.github.com/Naveenguptha370')).toBe('github.com');
  });
});
