export interface ExtractedResumeSections {
  summary: string[];
  skills: string[];
  experience: string[];
  education: string[];
  projects: string[];
}

const HEADING_MAP: Record<string, keyof ExtractedResumeSections> = {
  summary: 'summary',
  objective: 'summary',
  profile: 'summary',
  skills: 'skills',
  'technical skills': 'skills',
  experience: 'experience',
  'work experience': 'experience',
  employment: 'experience',
  education: 'education',
  projects: 'projects',
};

/**
 * Split raw resume text into normalized section line arrays.
 */
export function splitResumeIntoSections(rawText: string): ExtractedResumeSections {
  const sections: ExtractedResumeSections = {
    summary: [],
    skills: [],
    experience: [],
    education: [],
    projects: [],
  };

  let activeSection: keyof ExtractedResumeSections | null = null;
  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const normalizedHeading = line.toLowerCase().replace(/[:\-]+$/, '').trim();
    if (normalizedHeading in HEADING_MAP) {
      activeSection = HEADING_MAP[normalizedHeading];
      continue;
    }
    if (activeSection) {
      sections[activeSection].push(line);
    }
  }

  return sections;
}
