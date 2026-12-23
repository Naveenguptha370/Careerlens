export interface RoadmapStep {
  phase: number;
  skill: string;
  estimatedHours: number;
  targetWeekStart: number;
  targetWeekEnd: number;
  milestone: string;
}

export interface LearningRoadmap {
  weeklyHours: number;
  totalEstimatedHours: number;
  totalWeeks: number;
  steps: RoadmapStep[];
}

/**
 * Generate a sequential week-by-week learning roadmap for missing skills.
 */
export function buildLearningRoadmap(missingSkills: string[], weeklyHours = 8): LearningRoadmap {
  const safeWeekly = Math.min(40, Math.max(2, weeklyHours));
  let cumulativeHours = 0;
  const steps: RoadmapStep[] = [];

  missingSkills.forEach((skill, idx) => {
    const cleaned = skill.trim();
    if (!cleaned) return;
    const estimatedHours = idx < 2 ? 12 : 8;
    const startWeek = Math.floor(cumulativeHours / safeWeekly) + 1;
    cumulativeHours += estimatedHours;
    const endWeek = Math.max(startWeek, Math.ceil(cumulativeHours / safeWeekly));

    steps.push({
      phase: steps.length + 1,
      skill: cleaned,
      estimatedHours,
      targetWeekStart: startWeek,
      targetWeekEnd: endWeek,
      milestone: `Complete hands-on mini-project and 10 interview drills in ${cleaned}.`,
    });
  });

  return {
    weeklyHours: safeWeekly,
    totalEstimatedHours: cumulativeHours,
    totalWeeks: cumulativeHours === 0 ? 0 : Math.ceil(cumulativeHours / safeWeekly),
    steps,
  };
}
