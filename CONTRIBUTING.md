# Contributing to EduSpark

## Workflow

1. Fork and create a branch
2. Run all checks:
   ```bash
   cd eduspark
   npx tsc --noEmit
   npm test
   npm run build
   ```
3. Open a Pull Request

## Quality Gates

- TypeScript: 0 errors
- Tests: 207+ passing
- Build: 64/64 pages

## Commit Convention

Use Conventional Commits: `feat`, `fix`, `docs`, `chore`
