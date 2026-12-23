export interface CoverLetterInput {
  candidateName: string;
  targetRole: string;
  companyName: string;
  highlightedSkills: string[];
  achievementSummary?: string;
  tone?: 'professional' | 'enthusiastic' | 'concise';
}

export interface CoverLetterDraft {
  subject: string;
  body: string;
  wordCount: number;
}

/**
 * Generate a structured, editable cover letter draft without external API dependencies.
 */
export function generateCoverLetterDraft(input: CoverLetterInput): CoverLetterDraft {
  const skillsList =
    input.highlightedSkills.length > 0
      ? input.highlightedSkills.slice(0, 6).join(', ')
      : 'software engineering, problem solving, and cross-functional collaboration';

  const opener =
    input.tone === 'enthusiastic'
      ? `I am thrilled to apply for the ${input.targetRole} position at ${input.companyName}.`
      : `I am writing to express my interest in the ${input.targetRole} position at ${input.companyName}.`;

  const achievement = input.achievementSummary?.trim()
    ? input.achievementSummary.trim()
    : `In my recent work, I have delivered reliable, user-focused solutions by applying ${skillsList}.`;

  const closing =
    input.tone === 'concise'
      ? `Thank you for considering my application. I welcome the opportunity to discuss how I can contribute to ${input.companyName}.`
      : `I admire ${input.companyName}'s focus on engineering excellence and would welcome the chance to discuss how my background in ${skillsList} aligns with your team's goals.`;

  const body = [
    `Dear Hiring Team at ${input.companyName},`,
    '',
    opener,
    '',
    `${achievement} My core technical strengths include ${skillsList}, which prepare me to contribute quickly and collaborate effectively across product and engineering teams.`,
    '',
    closing,
    '',
    'Sincerely,',
    input.candidateName,
  ].join('\n');

  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
  return {
    subject: `Application for ${input.targetRole} — ${input.candidateName}`,
    body,
    wordCount,
  };
}
