export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'GUEST' | 'JOB_SEEKER' | 'ADMIN' | string;
  status: string;
  emailVerified: boolean;
  createdAt?: string;
  profile?: UserProfile | null;
}

export interface UserProfile {
  headline?: string | null;
  bio?: string | null;
  phone?: string | null;
  location?: string | null;
  currentTitle?: string | null;
  targetRole?: string | null;
  experienceYears?: number | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
  preferredLocations?: string[];
  emailNotifications?: boolean;
  interviewReminders?: boolean;
  skillReminders?: boolean;
  themePreference?: 'light' | 'dark' | 'system';
}

export interface ResumeItem {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  version: number;
  isPrimary: boolean;
  latestScore: number | null;
  lastAnalyzedAt: string | null;
  rawText?: string | null;
  parsedData?: {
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
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeAnalysis {
  id: string;
  resumeId: string;
  resume?: { id: string; title: string; fileName: string };
  overallScore: number;
  scores: Record<string, number>;
  strengths: string[];
  weaknesses: string[];
  missingSections: string[];
  formattingIssues: string[];
  suggestions: Array<{ section: string; priority: string; advice: string }>;
  bulletImprovements: Array<{ original: string; suggested: string; reason: string }>;
  disclaimer: string;
  isDemoMode: boolean;
  modelUsed?: string | null;
  createdAt: string;
}

export interface JobDescription {
  id: string;
  title: string;
  company: string;
  location?: string | null;
  workMode?: string | null;
  experienceLevel?: string | null;
  salaryRange?: string | null;
  sourceUrl?: string | null;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  isCatalog: boolean;
  isSaved: boolean;
  createdAt: string;
}

export interface JobMatch {
  id: string;
  resumeId: string;
  jobDescriptionId: string;
  resume?: { id: string; title: string; fileName: string };
  jobDescription?: { id: string; title: string; company: string; location?: string | null };
  compatibilityScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  partialSkills: string[];
  experienceGaps: string[];
  keywordCoverage: number;
  recommendations: string[];
  disclaimer: string;
  isDemoMode: boolean;
  createdAt: string;
}

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  location?: string | null;
  workMode?: string | null;
  salaryRange?: string | null;
  jobUrl?: string | null;
  jobDescription?: string | null;
  status: string;
  priority: string;
  appliedDate?: string | null;
  recruiterName?: string | null;
  recruiterEmail?: string | null;
  notes?: string | null;
  statusHistory?: Array<{ id: string; fromStatus?: string | null; toStatus: string; note?: string | null; changedAt: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface UserSkill {
  id: string;
  status: 'NOT_STARTED' | 'LEARNING' | 'FAMILIAR' | 'PROFICIENT';
  proficiency: number;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  source: string;
  notes?: string | null;
  targetDate?: string | null;
  skill: { id: string; name: string; category: string };
}

export interface LearningGoal {
  id: string;
  title: string;
  description?: string | null;
  skillName?: string | null;
  status: string;
  priority: string;
  progress: number;
  targetDate?: string | null;
  resources: Array<{ title: string; url: string; type?: string }>;
  milestones: Array<{ id: string; title: string; isCompleted: boolean; orderIndex: number }>;
  createdAt: string;
}

export interface Interview {
  id: string;
  title: string;
  company?: string | null;
  role?: string | null;
  type: string;
  status: string;
  scheduledAt?: string | null;
  notes?: string | null;
  questions?: InterviewQuestion[];
  _count?: { questions: number; sessions: number };
}

export interface InterviewQuestion {
  id: string;
  category: string;
  difficulty: string;
  question: string;
  sampleGuidance?: string | null;
  isSaved: boolean;
  answers?: Array<{
    id: string;
    answerText: string;
    feedback?: string | null;
    strengths: string[];
    improvements: string[];
    clarityScore?: number | null;
    isDemoMode: boolean;
    createdAt: string;
  }>;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}
