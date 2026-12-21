import fs from 'fs/promises';
import mammoth from 'mammoth';

export interface ParsedResumeData {
  name: string | null;
  email: string | null;
  phone: string | null;
  summary: string | null;
  skills: string[];
  education: string[];
  experience: string[];
  projects: string[];
  certifications: string[];
  achievements: string[];
}

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'Express',
  'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring Boot', 'C#', '.NET', 'Go', 'Rust',
  'C++', 'SQL', 'PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'Prisma', 'GraphQL',
  'REST API', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'CI/CD', 'Git',
  'GitHub Actions', 'Linux', 'Tailwind CSS', 'HTML', 'CSS', 'Jest', 'Vitest', 'Playwright',
  'Cypress', 'Machine Learning', 'NLP', 'PyTorch', 'TensorFlow', 'Pandas', 'NumPy',
  'System Design', 'Microservices', 'Agile', 'Scrum', 'Communication', 'Leadership',
  'Problem Solving', 'Teamwork',
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractSection(text: string, headers: string[]): string[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const headerPattern = new RegExp(`^(${headers.map(escapeRegex).join('|')})\\s*:?$`, 'i');
  const anyHeaderPattern = /^(summary|professional summary|objective|profile|skills|technical skills|education|experience|work experience|employment|projects|personal projects|certifications|licenses|achievements|awards|honors|publications)\s*:?$/i;

  let capturing = false;
  const result: string[] = [];

  for (const line of lines) {
    if (!line) continue;
    if (headerPattern.test(line)) {
      capturing = true;
      continue;
    }
    if (capturing && anyHeaderPattern.test(line)) {
      break;
    }
    if (capturing) {
      result.push(line.replace(/^[•\-*]\s*/, ''));
    }
  }
  return result.slice(0, 20);
}

export function extractStructuredResume(rawText: string): ParsedResumeData {
  const cleaned = rawText.replace(/\r/g, '').trim();
  const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);

  const emailMatch = cleaned.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = cleaned.match(/(\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);

  const firstLine = lines[0] ?? null;
  const name = firstLine && firstLine.length < 60 && !firstLine.includes('@') ? firstLine : null;

  const detectedSkills = KNOWN_SKILLS.filter((skill) => {
    const regex = new RegExp(`(^|[^a-zA-Z0-9])${escapeRegex(skill)}([^a-zA-Z0-9]|$)`, 'i');
    return regex.test(cleaned);
  });

  const summaryLines = extractSection(cleaned, ['summary', 'professional summary', 'objective', 'profile']);

  return {
    name,
    email: emailMatch ? emailMatch[0] : null,
    phone: phoneMatch ? phoneMatch[0] : null,
    summary: summaryLines.length ? summaryLines.join(' ') : null,
    skills: detectedSkills,
    education: extractSection(cleaned, ['education']),
    experience: extractSection(cleaned, ['experience', 'work experience', 'employment']),
    projects: extractSection(cleaned, ['projects', 'personal projects']),
    certifications: extractSection(cleaned, ['certifications', 'licenses']),
    achievements: extractSection(cleaned, ['achievements', 'awards', 'honors']),
  };
}

export async function parseResumeFile(filePath: string, mimeType: string): Promise<{ rawText: string; parsed: ParsedResumeData }> {
  const buffer = await fs.readFile(filePath);
  let rawText = '';

  if (mimeType === 'application/pdf') {
    const pdfParseModule = await import('pdf-parse');
    const pdfParse = (pdfParseModule.default ?? pdfParseModule) as unknown as (buf: Buffer) => Promise<{ text: string }>;
    const result = await pdfParse(buffer);
    rawText = result.text || '';
  } else if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    rawText = result.value || '';
  } else {
    rawText = buffer.toString('utf8');
  }

  return {
    rawText: rawText.slice(0, 50000),
    parsed: extractStructuredResume(rawText),
  };
}
