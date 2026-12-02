# Security Policy

## Reporting a Vulnerability

Please do NOT open a public issue. Contact: roaaalswidany@gmail.com

## Security Measures

- Privilege escalation prevented at Zod schema level
- JWT role claims re-read from DB on every privileged action
- Rate limiting on all sensitive endpoints
- Upload validation with byte-level content-type detection
- SQL injection prevented via Prisma parameterized queries
