export interface RubricEvaluation {
  coveredTopics: string[];
  missingTopics: string[];
  hasStarStructure: boolean;
  rubricScore: number;
}

/**
 * Evaluate a mock interview answer against expected technical/behavioral topics and STAR cues.
 */
export function scoreStructuredAnswer(answerText: string, expectedTopics: string[]): RubricEvaluation {
  const lower = answerText.toLowerCase();
  const coveredTopics: string[] = [];
  const missingTopics: string[] = [];

  for (const topic of expectedTopics) {
    const cleaned = topic.trim();
    if (!cleaned) continue;
    if (lower.includes(cleaned.toLowerCase())) {
      coveredTopics.push(cleaned);
    } else {
      missingTopics.push(cleaned);
    }
  }

  const hasSituationOrTask = /\b(situation|context|problem|challenge|task|goal)\b/i.test(answerText);
  const hasActionAndResult = /\b(built|implemented|led|reduced|improved|result|outcome|impact|%)\b/i.test(
    answerText
  );
  const hasStarStructure = hasSituationOrTask && hasActionAndResult;

  const topicRatio =
    expectedTopics.length > 0 ? coveredTopics.length / expectedTopics.length : 1;
  const rubricScore = Math.min(
    100,
    Math.round(topicRatio * 70 + (hasStarStructure ? 30 : 10))
  );

  return {
    coveredTopics,
    missingTopics,
    hasStarStructure,
    rubricScore,
  };
}
