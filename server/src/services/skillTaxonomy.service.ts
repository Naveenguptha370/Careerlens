import { normalizeSkillName } from '../utils/textSanitizer.js';

export type SkillCategory = 'FRONTEND' | 'BACKEND' | 'DATA' | 'CLOUD_DEVOPS' | 'TESTING' | 'GENERAL';

const CATEGORY_MAP: Record<string, SkillCategory> = {
  react: 'FRONTEND',
  typescript: 'FRONTEND',
  javascript: 'FRONTEND',
  tailwind: 'FRONTEND',
  'node.js': 'BACKEND',
  express: 'BACKEND',
  python: 'BACKEND',
  java: 'BACKEND',
  postgresql: 'DATA',
  sql: 'DATA',
  sqlite: 'DATA',
  prisma: 'DATA',
  docker: 'CLOUD_DEVOPS',
  kubernetes: 'CLOUD_DEVOPS',
  aws: 'CLOUD_DEVOPS',
  git: 'CLOUD_DEVOPS',
  vitest: 'TESTING',
  playwright: 'TESTING',
  jest: 'TESTING',
};

/**
 * Categorize candidate skills into engineering domains and compute domain breadth.
 */
export function classifySkillPortfolio(skills: string[]): {
  byCategory: Record<SkillCategory, string[]>;
  coveredCategories: number;
} {
  const byCategory: Record<SkillCategory, string[]> = {
    FRONTEND: [],
    BACKEND: [],
    DATA: [],
    CLOUD_DEVOPS: [],
    TESTING: [],
    GENERAL: [],
  };

  const seen = new Set<string>();
  for (const raw of skills) {
    const canonical = normalizeSkillName(raw);
    if (!canonical || seen.has(canonical.toLowerCase())) continue;
    seen.add(canonical.toLowerCase());
    const cat = CATEGORY_MAP[canonical.toLowerCase()] ?? 'GENERAL';
    byCategory[cat].push(canonical);
  }

  const coveredCategories = Object.values(byCategory).filter((list) => list.length > 0).length;
  return { byCategory, coveredCategories };
}
