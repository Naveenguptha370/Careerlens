import { normalizeSkillName } from '../utils/textSanitizer.js';

export interface CandidateProfileInput {
  skills: string[];
  preferredLocations?: string[];
  remoteOnly?: boolean;
}

export interface JobCandidateInput {
  id: string;
  title: string;
  company: string;
  location?: string | null;
  isRemote?: boolean;
  requiredSkills: string[];
  preferredSkills?: string[];
}

export interface RankedJobRecommendation {
  jobId: string;
  title: string;
  company: string;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  locationMatched: boolean;
}

/**
 * Rank job postings deterministically by skill match, remote preference, and location fit.
 */
export function rankJobRecommendations(
  candidate: CandidateProfileInput,
  jobs: JobCandidateInput[]
): RankedJobRecommendation[] {
  const owned = new Set(candidate.skills.map(normalizeSkillName).filter(Boolean).map((s) => s.toLowerCase()));
  const prefLocs = (candidate.preferredLocations ?? []).map((l) => l.trim().toLowerCase()).filter(Boolean);

  return jobs
    .map((job) => {
      const reqs = job.requiredSkills.map(normalizeSkillName).filter(Boolean);
      const prefs = (job.preferredSkills ?? []).map(normalizeSkillName).filter(Boolean);

      const matchedReq = reqs.filter((s) => owned.has(s.toLowerCase()));
      const missingReq = reqs.filter((s) => !owned.has(s.toLowerCase()));
      const matchedPref = prefs.filter((s) => owned.has(s.toLowerCase()));

      const reqRatio = reqs.length > 0 ? matchedReq.length / reqs.length : 1;
      const prefRatio = prefs.length > 0 ? matchedPref.length / prefs.length : reqRatio;

      const jobLoc = (job.location ?? '').trim().toLowerCase();
      const locationMatched = Boolean(
        job.isRemote ||
          (!candidate.remoteOnly && (prefLocs.length === 0 || prefLocs.some((loc) => jobLoc.includes(loc))))
      );

      const baseScore = reqRatio * 70 + prefRatio * 15 + (locationMatched ? 15 : 0);
      const score = Math.min(100, Math.max(0, Math.round(baseScore)));

      return {
        jobId: job.id,
        title: job.title,
        company: job.company,
        score,
        matchedSkills: [...new Set([...matchedReq, ...matchedPref])],
        missingSkills: missingReq,
        locationMatched,
      };
    })
    .sort((a, b) => b.score - a.score);
}
