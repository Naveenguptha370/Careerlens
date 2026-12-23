export type ApplicationStatus = 'SAVED' | 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'REJECTED';

export interface ApplicationSummaryItem {
  id: string;
  company: string;
  jobTitle: string;
  status: ApplicationStatus;
  location?: string | null;
}

const STAGE_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  SAVED: ['APPLIED', 'REJECTED'],
  APPLIED: ['SCREENING', 'INTERVIEW', 'REJECTED'],
  SCREENING: ['INTERVIEW', 'OFFER', 'REJECTED'],
  INTERVIEW: ['OFFER', 'REJECTED'],
  OFFER: ['REJECTED'],
  REJECTED: ['APPLIED'],
};

/**
 * Group applications into Kanban columns by status.
 */
export function groupApplicationsByStatus<T extends ApplicationSummaryItem>(
  applications: T[]
): Record<ApplicationStatus, T[]> {
  const grouped: Record<ApplicationStatus, T[]> = {
    SAVED: [],
    APPLIED: [],
    SCREENING: [],
    INTERVIEW: [],
    OFFER: [],
    REJECTED: [],
  };
  for (const app of applications) {
    if (app.status in grouped) {
      grouped[app.status].push(app);
    }
  }
  return grouped;
}

/**
 * Return valid next pipeline statuses for a given application stage.
 */
export function getNextAllowedStages(current: ApplicationStatus): ApplicationStatus[] {
  return STAGE_TRANSITIONS[current] ?? [];
}

/**
 * Filter applications client-side by company, role title, or location.
 */
export function filterApplicationsByQuery<T extends ApplicationSummaryItem>(
  applications: T[],
  query: string
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return applications;
  return applications.filter(
    (app) =>
      app.company.toLowerCase().includes(q) ||
      app.jobTitle.toLowerCase().includes(q) ||
      (app.location ?? '').toLowerCase().includes(q)
  );
}
