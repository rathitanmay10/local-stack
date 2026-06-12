# LocalStack — Project Instructions

Local-first knowledge/productivity platform. Monorepo: `backend/` (FastAPI) + `frontend/` (React SPA). Single user, no auth — isolation unit is the **workspace** (`X-Workspace-Id` header).

## Commands

```bash
# Backend (run from backend/)
uv run uvicorn app.main:app --port 8000   # dev server
uv run ruff check app/                     # lint
uv run alembic revision --autogenerate -m "..." && uv run alembic upgrade head
uv run pytest                              # user runs tests — suggest, don't run

# Frontend (run from frontend/)
pnpm dev          # dev server :5173, proxies /api → :8000
pnpm build        # tsc -b && vite build — use as typecheck gate
```

## Hard Rules (full detail in subfolder CLAUDE.md files)

- Backend: every workspace-scoped query filters `workspace_id` AND `is_deleted.is_(False)`. CRUD flushes, services commit. Use the `fastapi` skill for any backend code.
- Frontend: features live in `src/features/<name>/` and never import each other; shared code only via `@/shared/*`. Route contract: each feature's `routes.tsx` exports `<name>Routes` array consumed by `src/app/router.tsx`.
- Heavy processing (extraction, OCR) goes through the `jobs` table + worker, never in request handlers.
- New searchable models need a `search_vector` TSVECTOR column + trigger in the Alembic migration (pattern in `.claude/docs/architecture.md`).

## Reference docs (read when relevant, don't preload)

- `.claude/docs/architecture.md` — data model, jobs pipeline, FTS trigger pattern, activity log
- `.claude/docs/api-endpoints.md` — full REST endpoint list
- `.claude/skills/fastapi/SKILL.md` — backend coding conventions (auto-loads via skill)

## Workflow

- Commit after each completed task/milestone (subject ≤50 chars, no body unless needed, no Co-Authored-By).
- Don't run pytest; suggest commands to the user.
