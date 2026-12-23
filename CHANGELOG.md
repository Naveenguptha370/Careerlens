# Changelog

## [1.1.0] - 2026-12-23

### Added
- **Career Intelligence Backend**: Weighted skill-gap matrix, ATS keyword density analyzer, cover letter draft generator, phased learning roadmap builder, composite interview readiness scorer, job deduplication, and formula-safe CSV exporter (`/api/career-intelligence/*`).
- **Career Tools Backend**: Engineering skill taxonomy classifier, resume version diffing, spaced interview cadence planner, total compensation offer comparator, and security audit summarizer (`/api/career-tools/*`).
- **Security & Middleware**: `X-Request-Id` correlation middleware, defense-in-depth HTTP security headers, password strength evaluator, upload file validator, URL validator, token fingerprinting, and log redaction helpers.
- **Frontend Hub & Components**: `CareerIntelligencePage` (`/career-intelligence`), `SkillGapMatrixCard`, `CoverLetterBuilder`, `LearningRoadmapPanel`, `OfferComparisonCard`, `MatchScoreBadge`, `SkillChipList`, `PaginationBar`, `StatTrendCard`, `ConfirmDialog`, `SearchInput`, `EmptyStateCard`, and custom hooks (`useDebounce`, `usePagination`, `useLocalStorage`, `useDocumentTitle`).
- **Testing & Documentation**: Comprehensive Vitest unit & Supertest integration suites, `scripts/count-loc.mjs`, and `docs/ARCHITECTURE.md`, `docs/API_CAREER_INTELLIGENCE.md`, `docs/SECURITY.md`, `docs/TESTING.md`, and `CONTRIBUTING.md`.

## [1.0.0] - 2026-12-22

### Added
- Initial CareerLens full-stack SaaS platform with SQLite, Prisma ORM, Express API, React UI, tests, Docker, and GitHub Actions CI.
