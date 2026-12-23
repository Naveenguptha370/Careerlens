import { describe, it, expect } from 'vitest';
import {
  filterApplicationsByQuery,
  getNextAllowedStages,
  groupApplicationsByStatus,
} from '../../client/src/utils/applicationHelpers.js';
import { cn } from '../../client/src/utils/cn.js';

describe('Wave 5 Client Application Helpers', () => {
  const sampleApps = [
    { id: '1', company: 'Acme Corp', jobTitle: 'Frontend Engineer', status: 'APPLIED' as const, location: 'Remote' },
    { id: '2', company: 'Beta Inc', jobTitle: 'Backend Engineer', status: 'INTERVIEW' as const, location: 'NYC' },
  ];

  it('groups applications by status and returns valid next transitions', () => {
    const grouped = groupApplicationsByStatus(sampleApps);
    expect(grouped.APPLIED).toHaveLength(1);
    expect(grouped.INTERVIEW).toHaveLength(1);
    expect(getNextAllowedStages('APPLIED')).toContain('INTERVIEW');
  });

  it('filters applications by company, title, or location', () => {
    expect(filterApplicationsByQuery(sampleApps, 'remote')).toHaveLength(1);
    expect(filterApplicationsByQuery(sampleApps, 'beta')).toHaveLength(1);
    expect(filterApplicationsByQuery(sampleApps, '')).toHaveLength(2);
  });

  it('merges conditional class names via cn helper', () => {
    expect(cn('px-2', false && 'hidden', 'text-sm')).toContain('px-2');
  });
});
