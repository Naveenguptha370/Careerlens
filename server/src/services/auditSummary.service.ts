export interface AuditEventInput {
  action: string;
  actorRole: string;
  success: boolean;
}

export interface SecurityAuditSummary {
  totalEvents: number;
  failedEvents: number;
  adminActions: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
}

/**
 * Summarize security-relevant activity log events into a risk posture indicator.
 */
export function summarizeSecurityAudit(events: AuditEventInput[]): SecurityAuditSummary {
  const failedEvents = events.filter((e) => !e.success).length;
  const adminActions = events.filter((e) => e.actorRole === 'ADMIN').length;

  let riskLevel: SecurityAuditSummary['riskLevel'] = 'LOW';
  if (failedEvents >= 10) riskLevel = 'HIGH';
  else if (failedEvents >= 3) riskLevel = 'MEDIUM';

  return {
    totalEvents: events.length,
    failedEvents,
    adminActions,
    riskLevel,
  };
}
