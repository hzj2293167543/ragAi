# Proposal: knowledge-workbench-demo

## Why
- Need a fast, local, demo-friendly implementation for interview evaluation.
- Must show full QA chain: asset list/create -> retrieve top3 -> answer with citations -> trace.
- Avoid infrastructure overhead (no DB registration, no CI dependency).

## What Changes
- Build a single-page React 19 frontend (no router).
- Build NestJS REST backend with DTO validation.
- Use JSON file as mock persistence layer.
- Add axios `apiClient` with unified interceptors and error handling.
- Add frontend ErrorBoundary and global error feedback component.
- Add local quality gates (Biome, Husky, lint-staged, commitlint, commitizen, Vitest).

## Success Criteria
- All P0 features are demoable end-to-end.
- `/assets` and `/ask` smoke tests pass.
- `pnpm typecheck && pnpm test` passes locally before push.
- README explains design trade-offs and future production evolution.

## Out of Scope
- Vector DB integration.
- Multi-tenant isolation implementation.
- Auth/permission system.
- Production deployment and CI pipelines.
