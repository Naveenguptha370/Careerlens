export interface OnboardingStateInput {
  hasProfileTargetRole: boolean;
  resumeCount: number;
  skillCount: number;
  applicationCount: number;
  mockInterviewCount: number;
}

export interface OnboardingChecklistStatus {
  completedSteps: string[];
  pendingSteps: string[];
  completionPct: number;
}

/**
 * Compute job seeker onboarding checklist progress across core CareerLens workflows.
 */
export function evaluateJobSeekerOnboarding(input: OnboardingStateInput): OnboardingChecklistStatus {
  const items: Array<{ label: string; done: boolean }> = [
    { label: 'Set target role in profile', done: input.hasProfileTargetRole },
    { label: 'Upload primary resume', done: input.resumeCount >= 1 },
    { label: 'Add at least 3 skills', done: input.skillCount >= 3 },
    { label: 'Track first job application', done: input.applicationCount >= 1 },
    { label: 'Complete a mock interview session', done: input.mockInterviewCount >= 1 },
  ];

  const completedSteps = items.filter((i) => i.done).map((i) => i.label);
  const pendingSteps = items.filter((i) => !i.done).map((i) => i.label);
  const completionPct = Math.round((completedSteps.length / items.length) * 100);

  return { completedSteps, pendingSteps, completionPct };
}
