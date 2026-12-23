# Testing Guide

## Running Automated Tests

```bash
# Typecheck both server and client workspaces
npm run typecheck

# Run all Vitest unit and integration suites
npm test

# Run production builds
npm run build
```

## Test Organization

- `tests/unit/`: Pure domain, AI deterministic mode, security, validation, and client utility unit tests.
- `tests/integration/`: Express + Supertest API route and middleware tests.
- `tests/e2e/`: Playwright end-to-end browser verification.
