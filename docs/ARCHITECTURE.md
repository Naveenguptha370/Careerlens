# CareerLens Architecture

CareerLens is structured as a TypeScript monorepo with two npm workspaces (`server/` and `client/`) backed by SQLite + Prisma ORM.

## Layers

1. **Client (`client/src/`)**: React 19 + Vite + Tailwind CSS v4 + TanStack Query.
   - Pages live in `client/src/pages/` (`DashboardPage`, `CareerIntelligencePage`, `MatcherPages`, `ApplicationPages`, `InterviewPages`, `AnalyticsPage`, `AdminPages`).
   - Reusable components in `client/src/components/` (`MatchScoreBadge`, `SkillChipList`, `CoverLetterBuilder`, `LearningRoadmapPanel`, `OfferComparisonCard`, `ConfirmDialog`, `PaginationBar`).
   - Typed API clients in `client/src/services/`.
2. **Server (`server/src/`)**: Node.js + Express + Zod + Prisma.
   - Middleware: `requestIdMiddleware`, `helmet`, `additionalSecurityHeaders`, `apiLimiter`, `authenticate`, `validate`, `errorHandler`.
   - Routes: `/api/auth`, `/api/resumes`, `/api/analysis`, `/api/jobs`, `/api/job-matches`, `/api/applications`, `/api/skills`, `/api/interviews`, `/api/analytics`, `/api/career-intelligence`, `/api/career-tools`, `/api/admin`.
   - AI & Deterministic Intelligence: `server/src/ai/` and `server/src/services/` operate in deterministic demo mode when `OPENAI_API_KEY` is unset.
3. **Database (`prisma/`)**: 20-model SQLite schema with WAL mode, migrations, and deterministic seed script.
