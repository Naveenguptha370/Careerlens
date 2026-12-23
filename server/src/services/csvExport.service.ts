export interface ApplicationCsvRow {
  id: string;
  company: string;
  jobTitle: string;
  status: string;
  location?: string | null;
  appliedAt?: string | null;
}

/**
 * Escape a CSV cell per RFC 4180 and neutralize spreadsheet formula injection (=, +, -, @).
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Serialize job applications into a safe CSV string.
 */
export function exportApplicationsToCsv(rows: ApplicationCsvRow[]): string {
  const header = ['ID', 'Company', 'Job Title', 'Status', 'Location', 'Applied At'].join(',');
  const lines = rows.map((row) =>
    [
      escapeCsvCell(row.id),
      escapeCsvCell(row.company),
      escapeCsvCell(row.jobTitle),
      escapeCsvCell(row.status),
      escapeCsvCell(row.location ?? ''),
      escapeCsvCell(row.appliedAt ?? ''),
    ].join(',')
  );
  return [header, ...lines].join('\n');
}
