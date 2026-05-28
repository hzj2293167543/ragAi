# Tasks: knowledge-workbench-demo

## 1. Project bootstrap
- [x] Initialize frontend with React 19 + Vite + TypeScript.
- [x] Initialize backend with NestJS and base module layout.
- [x] Configure pnpm workspace (lightweight, no heavy monorepo tooling).
- [x] Configure Volta pin for Node and pnpm versions.

## 2. Backend core
- [x] Implement JSON storage service (`data/assets.json`) with seed logic.
- [x] Implement `GET /assets` and `POST /assets`.
- [x] Add DTO validation for create/search/ask payloads.
- [x] Implement retrieval scoring and `POST /search` (top3).
- [x] Implement `POST /ask` orchestration with citations and trace-ready payload.

## 3. Frontend core
- [x] Build single-page three-column layout (assets / QA / trace).
- [x] Implement asset list and create form.
- [x] Implement question submit, answer, citations, and search result display.
- [x] Implement trace panel using same `/ask` payload.

## 4. Frontend reliability
- [x] Create axios `apiClient` with request/response interceptors.
- [x] Normalize API errors and map to global user-facing messages.
- [x] Add ErrorBoundary fallback UI and global error toast/alert component.

## 5. Local quality gates
- [x] Configure Biome scripts (`lint`, `format`, `check`).
- [x] Configure cspell scripts and dictionary (`spellcheck`, project words).
- [x] Configure Husky + lint-staged (pre-commit).
- [x] Configure commitlint + commitizen (commit-msg + `pnpm commit`).
- [x] Configure pre-push hook: `pnpm typecheck && pnpm test && pnpm spellcheck`.

## 6. Testing
- [x] Add Vitest baseline tests for key UI/business logic.
- [x] Add supertest smoke tests for `/assets` and `/ask`.
- [x] Ensure `pnpm test` includes API smoke and frontend tests.

## 7. Docs & handoff
- [x] Complete README runbook and technical trade-off notes.
- [x] Document unfinished items and next iteration roadmap.
- [x] Answer five required interview questions in README.
