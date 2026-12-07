# Security Policy

## Reporting a Vulnerability

Please do NOT open a public issue. Contact: roaaalswidany@gmail.com

## Security Measures

- Roles: registration accepts only CLIENT or STUDENT (anything else becomes STUDENT); CREATOR is earned only through a certification; role changes are server-side conditional updates
- Sensitive operations re-read the role and account status from the database (`getFreshUser`); the JWT role is used for routing only
- Rate limiting on authentication and other sensitive operations (`eduspark/lib/security/rate-limit.ts`)
- Upload validation with byte-level content-type detection
- SQL injection prevented via Prisma parameterized queries
