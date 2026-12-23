const STRONG_ACTION_VERBS = new Set([
  'architected',
  'automated',
  'built',
  'created',
  'delivered',
  'designed',
  'engineered',
  'improved',
  'launched',
  'led',
  'migrated',
  'optimized',
  'reduced',
  'scaled',
  'shipped',
]);

export interface BulletEvaluation {
  bullet: string;
  startsWithActionVerb: boolean;
  hasMetric: boolean;
  score: number;
}

/**
 * Score resume experience bullet points for action-verb openings and quantified impact.
 */
export function analyzeResumeBullets(bullets: string[]): {
  averageScore: number;
  items: BulletEvaluation[];
} {
  const items: BulletEvaluation[] = bullets
    .map((b) => b.trim())
    .filter(Boolean)
    .map((bullet) => {
      const firstWord = bullet.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '') ?? '';
      const startsWithActionVerb = STRONG_ACTION_VERBS.has(firstWord);
      const hasMetric = /\b\d+(?:\.\d+)?%|\$\d+|\b\d+\+?\b/.test(bullet);
      const goodLength = bullet.length >= 35 && bullet.length <= 220;

      const score =
        (startsWithActionVerb ? 40 : 15) + (hasMetric ? 40 : 10) + (goodLength ? 20 : 5);
      return {
        bullet,
        startsWithActionVerb,
        hasMetric,
        score: Math.min(100, score),
      };
    });

  const averageScore =
    items.length === 0
      ? 0
      : Math.round(items.reduce((sum, item) => sum + item.score, 0) / items.length);

  return { averageScore, items };
}
