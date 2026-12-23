export interface JobPostingSignatureInput {
  id: string;
  title: string;
  company: string;
  location?: string | null;
}

export interface DeduplicationResult<T extends JobPostingSignatureInput> {
  unique: T[];
  duplicates: T[];
}

function buildSignature(job: JobPostingSignatureInput): string {
  const norm = (v: string | null | undefined) =>
    (v ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  return `${norm(job.company)}::${norm(job.title)}::${norm(job.location)}`;
}

/**
 * Identify and separate duplicate job postings using normalized company/title/location signatures.
 */
export function deduplicateJobPostings<T extends JobPostingSignatureInput>(jobs: T[]): DeduplicationResult<T> {
  const seen = new Set<string>();
  const unique: T[] = [];
  const duplicates: T[] = [];

  for (const job of jobs) {
    const sig = buildSignature(job);
    if (seen.has(sig)) {
      duplicates.push(job);
    } else {
      seen.add(sig);
      unique.push(job);
    }
  }

  return { unique, duplicates };
}
