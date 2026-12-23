# CareerLens — AI-Powered Job Application Intelligence Platform

CareerLens is a full-stack SaaS platform that helps job seekers upload and analyze resumes, match job descriptions, identify skill gaps, track applications in Kanban or table views, prepare for interviews, and monitor real career analytics.

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Recharts, Lucide React, Zod
- **Backend**: Node.js, Express, TypeScript, REST API, JWT + HTTP-only rotated refresh cookies, bcryptjs, Helmet, Rate Limiting, OpenAPI/Swagger
- **Database**: **SQLite** via **Prisma ORM** (20 relational models, migrations, WAL mode, seed script)
- **AI Layer**: OpenAI API (backend-only, Zod-validated structured outputs, prompt-injection fencing) with an explicit deterministic Demo Mode when `OPENAI_API_KEY` is unset
- **Parsing**: PDF (`pdf-parse`) & DOCX (`mammoth`) via Multer private storage
- **Testing & DevOps**: Vitest, Supertest, Playwright, Docker, Docker Compose, GitHub Actions

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env

# 3. Generate Prisma client, apply SQLite migrations, and seed sample data
npx prisma generate
npx prisma migrate dev
npm run prisma:seed

# 4. Run backend + frontend concurrently
npm run dev
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api`
- **Swagger / OpenAPI Docs**: `http://localhost:5000/api/docs`

### Seeded Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Job Seeker | `demo@careerlens.local` | `DemoUser123!` |
| Administrator | `admin@careerlens.local` | `AdminPass123!` |

## Testing & Verification

```bash
npm run typecheck
npm test
npm run build
```

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Career Intelligence & Tools API](docs/API_CAREER_INTELLIGENCE.md)
- [Security Controls](docs/SECURITY.md)
- [Testing Guide](docs/TESTING.md)
- [SQLite Backup & Restore Guide](docs/BACKUP_RESTORE.md)
- OpenAPI documentation served live at `/api/docs`
- Environment variables documented in [`.env.example`](.env.example)

## Important Disclaimers

- Resume quality scores are **platform-generated estimates**, not employer ATS scores or hiring predictions.
- Job match compatibility scores do **not** guarantee interviews or job offers.
- When `OPENAI_API_KEY` is not set, AI endpoints explicitly mark responses with `isDemoMode: true`.
