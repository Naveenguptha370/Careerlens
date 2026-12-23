export interface PracticeCadencePlan {
  daysUntilInterview: number;
  recommendedSessions: number;
  focusAreas: string[];
}

/**
 * Recommend a spaced-repetition mock interview schedule before an upcoming interview.
 */
export function buildInterviewCadence(
  interviewDateIso: string,
  weakCategories: string[],
  now: Date = new Date()
): PracticeCadencePlan {
  const target = new Date(interviewDateIso);
  const diffMs = Number.isNaN(target.getTime()) ? 0 : target.getTime() - now.getTime();
  const daysUntilInterview = Math.max(0, Math.ceil(diffMs / 86_400_000));

  const recommendedSessions =
    daysUntilInterview === 0 ? 1 : Math.min(10, Math.max(2, Math.ceil(daysUntilInterview / 2)));

  const focusAreas =
    weakCategories.length > 0 ? weakCategories.slice(0, 4) : ['TECHNICAL', 'BEHAVIORAL', 'PROBLEM_SOLVING'];

  return {
    daysUntilInterview,
    recommendedSessions,
    focusAreas,
  };
}
