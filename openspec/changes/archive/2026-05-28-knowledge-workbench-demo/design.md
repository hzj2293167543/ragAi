# Design: knowledge-workbench-demo

## Architecture
- Frontend: React 19 + Vite + TypeScript + Tailwind.
- Backend: NestJS REST API.
- Storage: JSON file (`data/assets.json`), seeded on first boot.

## Data Flow
1. User submits question in frontend.
2. Frontend calls `POST /ask` via axios `apiClient`.
3. Backend `AskService` calls `SearchService` exactly once.
4. Backend returns `{ query, results, answer, citations }`.
5. Frontend renders answer/citations and mirrors same payload to Trace panel.

## API Contract
- `GET /assets`: list all assets.
- `POST /assets`: create asset with DTO validation.
- `POST /search`: retrieve top3 results with score/snippet.
- `POST /ask`: orchestrated answer response from retrieval result.

## Error Handling
- Backend:
  - DTO validation errors -> 400 with structured message.
  - Internal errors -> 500 with stable error envelope.
- Frontend:
  - axios response interceptor converts backend errors to normalized shape.
  - Global error UI component displays user-friendly message.
  - ErrorBoundary catches render-time crashes to avoid white screen.

## Quality Gates
- Formatting/linting: Biome.
- Spell checking: cspell.
- Git hooks:
  - pre-commit: lint-staged + biome on staged files.
  - commit-msg: commitlint.
  - pre-push: `pnpm typecheck && pnpm test && pnpm spellcheck`.
- Testing:
  - Vitest for frontend/core logic.
  - supertest smoke for `GET /assets` and `POST /ask`.
