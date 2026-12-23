export interface LearningGoalInput {
  id: string;
  title: string;
  progressPct: number;
  targetDate?: string | Date | null;
  completed?: boolean;
}

export interface LearningGoalPortfolioSummary {
  totalGoals: number;
  completedGoals: number;
  averageProgressPct: number;
  overdueGoals: number;
}

/**
 * Aggregate learning goal progress and identify overdue milestones.
 */
export function computeLearningGoalProgress(
  goals: LearningGoalInput[],
  now: Date = new Date()
): LearningGoalPortfolioSummary {
  if (goals.length === 0) {
    return { totalGoals: 0, completedGoals: 0, averageProgressPct: 0, overdueGoals: 0 };
  }

  let completedGoals = 0;
  let overdueGoals = 0;
  let progressSum = 0;

  for (const goal of goals) {
    const clamped = Math.min(100, Math.max(0, goal.progressPct));
    const isDone = Boolean(goal.completed || clamped >= 100);
    if (isDone) completedGoals += 1;
    progressSum += clamped;

    if (!isDone && goal.targetDate) {
      const target = new Date(goal.targetDate);
      if (!Number.isNaN(target.getTime()) && target.getTime() < now.getTime()) {
        overdueGoals += 1;
      }
    }
  }

  return {
    totalGoals: goals.length,
    completedGoals,
    averageProgressPct: Math.round(progressSum / goals.length),
    overdueGoals,
  };
}
