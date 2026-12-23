# Career Intelligence & Career Tools API

All endpoints below require `Authorization: Bearer <access_token>`.

## `/api/career-intelligence`

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/career-intelligence/skill-gap` | Compute weighted skill readiness & recommended learning order |
| `POST` | `/api/career-intelligence/keyword-density` | Measure ATS keyword frequency & coverage % |
| `POST` | `/api/career-intelligence/cover-letter` | Generate structured, editable cover letter draft |
| `POST` | `/api/career-intelligence/learning-roadmap` | Build phased week-by-week upskilling roadmap |
| `POST` | `/api/career-intelligence/interview-readiness` | Compute composite interview readiness index |

## `/api/career-tools`

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/career-tools/skill-taxonomy` | Classify skills by engineering domain |
| `POST` | `/api/career-tools/resume-diff` | Compare two resume versions (added/removed skills & word delta) |
| `POST` | `/api/career-tools/offer-comparison` | Rank job offers by total compensation & remote savings |
| `POST` | `/api/career-tools/interview-cadence` | Generate spaced-repetition mock interview schedule |
