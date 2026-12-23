export type ApplicationStage = 'SAVED' | 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'REJECTED';

export interface ApplicationMetricInput {
  status: ApplicationStage;
  appliedAt?: Date | string | null;
  respondedAt?: Date | string | null;
}

export interface FunnelMetricsSummary {
  totalApplications: number;
  activePipelineCount: number;
  interviewRatePct: number;
  offerRatePct: number;
  rejectionRatePct: number;
  avgResponseDays: number | null;
  stageCounts: Record<ApplicationStage, number>;
}

/**
 * Compute job application pipeline conversion rates and average employer response time.
 */
export function computeFunnelConversion(applications: ApplicationMetricInput[]): FunnelMetricsSummary {
  const stageCounts: Record<ApplicationStage, number> = {
    SAVED: 0,
    APPLIED: 0,
    SCREENING: 0,
    INTERVIEW: 0,
    OFFER: 0,
    REJECTED: 0,
  };

  let responseDaysTotal = 0;
  let responseCount = 0;

  for (const app of applications) {
    if (app.status in stageCounts) {
      stageCounts[app.status] += 1;
    }
    if (app.appliedAt && app.respondedAt) {
      const start = new Date(app.appliedAt).getTime();
      const end = new Date(app.respondedAt).getTime();
      if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
        responseDaysTotal += (end - start) / 86_400_000;
        responseCount += 1;
      }
    }
  }

  const submitted = applications.length - stageCounts.SAVED;
  const reachedInterview = stageCounts.INTERVIEW + stageCounts.OFFER;
  const denom = Math.max(1, submitted);

  return {
    totalApplications: applications.length,
    activePipelineCount: stageCounts.APPLIED + stageCounts.SCREENING + stageCounts.INTERVIEW,
    interviewRatePct: submitted === 0 ? 0 : Math.round((reachedInterview / denom) * 100),
    offerRatePct: submitted === 0 ? 0 : Math.round((stageCounts.OFFER / denom) * 100),
    rejectionRatePct: submitted === 0 ? 0 : Math.round((stageCounts.REJECTED / denom) * 100),
    avgResponseDays: responseCount > 0 ? Number((responseDaysTotal / responseCount).toFixed(1)) : null,
    stageCounts,
  };
}
