export interface SalaryBenchmarkComparison {
  fit: 'ABOVE_TARGET' | 'WITHIN_RANGE' | 'BELOW_TARGET' | 'UNSPECIFIED';
  midpointUsd: number | null;
  deltaFromTargetUsd: number | null;
}

/**
 * Compare a job's annual salary range against a candidate's target compensation.
 */
export function compareSalaryToTarget(
  minUsd: number | null,
  maxUsd: number | null,
  targetAnnualUsd: number
): SalaryBenchmarkComparison {
  if (minUsd === null && maxUsd === null) {
    return { fit: 'UNSPECIFIED', midpointUsd: null, deltaFromTargetUsd: null };
  }

  const low = minUsd ?? maxUsd ?? 0;
  const high = maxUsd ?? minUsd ?? low;
  const midpointUsd = Math.round((low + high) / 2);
  const deltaFromTargetUsd = midpointUsd - Math.round(targetAnnualUsd);

  let fit: SalaryBenchmarkComparison['fit'] = 'WITHIN_RANGE';
  if (low >= targetAnnualUsd) {
    fit = 'ABOVE_TARGET';
  } else if (high < targetAnnualUsd) {
    fit = 'BELOW_TARGET';
  }

  return { fit, midpointUsd, deltaFromTargetUsd };
}
