import { describe, it, expect } from 'vitest';
import {
  formatFileSize,
  formatMatchPercentage,
  formatRelativeDate,
  formatSalaryCurrency,
} from '../../client/src/utils/formatters.js';

describe('Wave 4 Client Formatters', () => {
  it('formats salary currency in full and compact forms', () => {
    expect(formatSalaryCurrency(125000)).toBe('$125,000');
    expect(formatSalaryCurrency(125000, true)).toBe('$125k');
    expect(formatSalaryCurrency(null)).toBe('Not specified');
  });

  it('formats file sizes and bounded match percentages', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatMatchPercentage(105)).toBe('100%');
    expect(formatMatchPercentage(-5)).toBe('0%');
  });

  it('formats relative dates cleanly', () => {
    const now = new Date('2026-12-23T12:00:00Z');
    expect(formatRelativeDate('2026-12-23T08:00:00Z', now)).toBe('Today');
    expect(formatRelativeDate('2026-12-22T08:00:00Z', now)).toBe('Yesterday');
    expect(formatRelativeDate('2026-12-18T08:00:00Z', now)).toBe('5d ago');
  });
});
