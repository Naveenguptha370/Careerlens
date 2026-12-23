# Security Policy & Controls

## Implemented Security Controls

- **Authentication & Sessions**: Short-lived JWT access tokens + HTTP-only rotated refresh cookies (`tokenFingerprint.ts` SHA-256 hashing).
- **HTTP Headers**: `helmet` + `additionalSecurityHeaders` (`Permissions-Policy`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` on `/api/auth`).
- **Input Validation**: Zod schemas on request bodies/queries (`validate.ts`), URL scheme allowlisting (`urlValidator.ts`), and search/HTML sanitization (`textSanitizer.ts`).
- **File Uploads**: Extension (`.pdf`, `.docx`, `.txt`), MIME allowlist, and size enforcement (`fileValidation.ts`).
- **Export Safety**: RFC 4180 CSV escaping with spreadsheet formula-injection neutralization (`csvExport.service.ts`).
- **Logging Hygiene**: Email masking and secret redaction (`maskSensitive.ts`).
