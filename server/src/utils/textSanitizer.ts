const SKILL_ALIASES: Record<string, string> = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  nodejs: 'Node.js',
  'node.js': 'Node.js',
  reactjs: 'React',
  react: 'React',
  postgres: 'PostgreSQL',
  postgresql: 'PostgreSQL',
  k8s: 'Kubernetes',
  py: 'Python',
  python: 'Python',
};

/**
 * Normalize search query strings by collapsing whitespace and stripping control characters.
 */
export function sanitizeSearchQuery(input: unknown, maxLength = 120): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Normalize common skill aliases into canonical display names for matching.
 */
export function normalizeSkillName(skill: string): string {
  const cleaned = skill.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const key = cleaned.toLowerCase();
  return SKILL_ALIASES[key] ?? cleaned;
}

/**
 * Strip HTML tags from untrusted text snippets before scoring or display.
 */
export function stripHtmlTags(input: string): string {
  return input.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Truncate text cleanly at word boundary when exceeding maxLength.
 */
export function truncateText(input: string, maxLength = 160): string {
  const normalized = input.trim();
  if (normalized.length <= maxLength) return normalized;
  const sliced = normalized.slice(0, Math.max(0, maxLength - 1));
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > maxLength * 0.5 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.trimEnd()}…`;
}
