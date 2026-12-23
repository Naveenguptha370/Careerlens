export interface ParsedSalaryRange {
  minAnnualUsd: number | null;
  maxAnnualUsd: number | null;
  currency: string;
}

export type PayPeriod = 'YEAR' | 'MONTH' | 'HOUR';

/**
 * Convert a compensation figure into an annualized estimate.
 */
export function normalizeAnnualCompensation(amount: number, period: PayPeriod = 'YEAR'): number {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  if (period === 'HOUR') return Math.round(amount * 2080);
  if (period === 'MONTH') return Math.round(amount * 12);
  return Math.round(amount);
}

/**
 * Parse salary strings like "$120k - $150k", "110,000 - 135,000", or "$65/hr".
 */
export function parseSalaryRange(raw: string | null | undefined): ParsedSalaryRange {
  if (!raw || !raw.trim()) {
    return { minAnnualUsd: null, maxAnnualUsd: null, currency: 'USD' };
  }

  const normalized = raw.trim().toLowerCase();
  const isHourly = /\/hr|per\s*hour|hourly/.test(normalized);
  const isMonthly = /\/mo|per\s*month|monthly/.test(normalized);
  const period: PayPeriod = isHourly ? 'HOUR' : isMonthly ? 'MONTH' : 'YEAR';

  const matches = [...normalized.matchAll(/(\d+(?:[.,]\d+)?)\s*(k)?/g)];
  const values = matches
    .map((m) => {
      const num = Number(m[1].replace(/,/g, ''));
      if (!Number.isFinite(num)) return null;
      const scaled = m[2] === 'k' ? num * 1000 : num;
      return normalizeAnnualCompensation(scaled, period);
    })
    .filter((v): v is number => v !== null && v > 0);

  if (values.length === 0) {
    return { minAnnualUsd: null, maxAnnualUsd: null, currency: 'USD' };
  }

  const minAnnualUsd = Math.min(...values);
  const maxAnnualUsd = Math.max(...values);
  return { minAnnualUsd, maxAnnualUsd, currency: 'USD' };
}
