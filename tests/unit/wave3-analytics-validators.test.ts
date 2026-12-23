import { describe, it, expect } from 'vitest';
import { buildNotificationDigest } from '../../server/src/services/notificationDigest.service.js';
import { computeWeeklyApplicationVelocity } from '../../server/src/services/careerVelocity.service.js';
import { compareSalaryToTarget } from '../../server/src/services/salaryBenchmark.service.js';
import { profileSettingsSchema } from '../../server/src/validators/profileSettings.validator.js';
import { jobFilterQuerySchema } from '../../server/src/validators/jobFilter.validator.js';

describe('Wave 3 Analytics & Validators', () => {
  it('builds unread notification digest grouped by type', () => {
    const digest = buildNotificationDigest([
      { id: '1', type: 'INTERVIEW', title: 'Mock review ready', isRead: false, createdAt: '2026-12-22T10:00:00Z' },
      { id: '2', type: 'INTERVIEW', title: 'Interview tomorrow', isRead: false, createdAt: '2026-12-23T08:00:00Z' },
      { id: '3', type: 'SYSTEM', title: 'Old notice', isRead: true, createdAt: '2026-12-20T08:00:00Z' },
    ]);
    expect(digest.unreadCount).toBe(2);
    expect(digest.byType).toEqual({ INTERVIEW: 2 });
    expect(digest.recentUnreadTitles[0]).toBe('Interview tomorrow');
  });

  it('computes weekly application submission velocity', () => {
    const now = new Date('2026-12-23T12:00:00Z');
    const vel = computeWeeklyApplicationVelocity(
      ['2026-12-22T10:00:00Z', '2026-12-21T10:00:00Z', '2026-12-10T10:00:00Z'],
      4,
      now
    );
    expect(vel.totalInWindow).toBe(3);
    expect(vel.weeklyBuckets).toEqual([0, 0, 1, 2]);
  });

  it('compares salary range against candidate target', () => {
    expect(compareSalaryToTarget(130000, 160000, 125000).fit).toBe('ABOVE_TARGET');
    expect(compareSalaryToTarget(100000, 140000, 125000).fit).toBe('WITHIN_RANGE');
    expect(compareSalaryToTarget(80000, 100000, 125000).fit).toBe('BELOW_TARGET');
  });

  it('validates profile settings and rejects unsafe javascript URLs', () => {
    expect(profileSettingsSchema.safeParse({ githubUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(
      profileSettingsSchema.safeParse({ githubUrl: 'https://github.com/alex', themePreference: 'dark' }).success
    ).toBe(true);
  });

  it('coerces and validates job filter query parameters', () => {
    const parsed = jobFilterQuerySchema.parse({ search: 'React', remoteOnly: 'true', page: '2', limit: '25' });
    expect(parsed.remoteOnly).toBe(true);
    expect(parsed.page).toBe(2);
    expect(parsed.limit).toBe(25);
  });
});
