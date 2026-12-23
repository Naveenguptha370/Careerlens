import { normalizeSkillName } from '../utils/textSanitizer.js';

export interface TargetSkillRequirement {
  name: string;
  weight?: number;
  required?: boolean;
}

export interface SkillGapReport {
  readinessPct: number;
  matchedSkills: string[];
  missingRequiredSkills: string[];
  missingOptionalSkills: string[];
  recommendedOrder: string[];
}

/**
 * Compute weighted skill readiness and prioritized learning order for a target role.
 */
export function computeSkillGapMatrix(
  userSkills: string[],
  requirements: TargetSkillRequirement[]
): SkillGapReport {
  const ownedSet = new Set(userSkills.map(normalizeSkillName).filter(Boolean).map((s) => s.toLowerCase()));

  let totalWeight = 0;
  let earnedWeight = 0;
  const matchedSkills: string[] = [];
  const missingRequired: Array<{ name: string; weight: number }> = [];
  const missingOptional: Array<{ name: string; weight: number }> = [];

  for (const req of requirements) {
    const canonical = normalizeSkillName(req.name);
    if (!canonical) continue;
    const weight = Math.max(1, req.weight ?? (req.required === false ? 1 : 2));
    totalWeight += weight;

    if (ownedSet.has(canonical.toLowerCase())) {
      earnedWeight += weight;
      matchedSkills.push(canonical);
    } else if (req.required === false) {
      missingOptional.push({ name: canonical, weight });
    } else {
      missingRequired.push({ name: canonical, weight });
    }
  }

  missingRequired.sort((a, b) => b.weight - a.weight);
  missingOptional.sort((a, b) => b.weight - a.weight);

  const readinessPct = totalWeight === 0 ? 100 : Math.round((earnedWeight / totalWeight) * 100);
  return {
    readinessPct,
    matchedSkills,
    missingRequiredSkills: missingRequired.map((s) => s.name),
    missingOptionalSkills: missingOptional.map((s) => s.name),
    recommendedOrder: [...missingRequired, ...missingOptional].map((s) => s.name),
  };
}
