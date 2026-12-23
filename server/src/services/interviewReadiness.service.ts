export interface InterviewReadinessSummary {
  compositeScore: number;
  tier: 'READY' | 'DEVELOPING' | 'FOUNDATIONAL';
  averagePracticeClarity: number;
  recommendations: string[];
}

/**
 * Calculate a candidate's composite interview readiness index from skill fit and practice scores.
 */
export function calculateInterviewReadiness(
  skillReadinessPct: number,
  practiceClarityScores: number[],
  applicationsCount = 0
): InterviewReadinessSummary {
  const clampedSkill = Math.min(100, Math.max(0, skillReadinessPct));
  const avgPractice =
    practiceClarityScores.length > 0
      ? Math.round(practiceClarityScores.reduce((acc, s) => acc + s, 0) / practiceClarityScores.length)
      : 0;

  const practiceFactor = practiceClarityScores.length > 0 ? avgPractice : clampedSkill * 0.6;
  const momentumBonus = Math.min(10, applicationsCount * 2);
  const compositeScore = Math.min(
    100,
    Math.round(clampedSkill * 0.5 + practiceFactor * 0.4 + momentumBonus)
  );

  const tier: InterviewReadinessSummary['tier'] =
    compositeScore >= 75 ? 'READY' : compositeScore >= 50 ? 'DEVELOPING' : 'FOUNDATIONAL';

  const recommendations: string[] = [];
  if (clampedSkill < 70) {
    recommendations.push('Close top missing required skills to lift role readiness above 70%.');
  }
  if (practiceClarityScores.length < 3) {
    recommendations.push('Complete at least 3 mock interview answer reviews to build STAR structure fluency.');
  }
  if (avgPractice > 0 && avgPractice < 70) {
    recommendations.push('Add quantified metrics and explicit personal actions to mock interview answers.');
  }
  if (recommendations.length === 0) {
    recommendations.push('Strong readiness profile — continue targeted company-specific scenario practice.');
  }

  return {
    compositeScore,
    tier,
    averagePracticeClarity: avgPractice,
    recommendations,
  };
}
