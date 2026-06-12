# LocalStack

Local-first personal knowledge + productivity platform. Notes, files, tasks, projects, and universal search in one workspace — everything stays on your machine.

## Stack

| Layer | Tech |
|---|---|
| Backend | Python 3.12, FastAPI, SQLAlchemy 2 (async) + asyncpg, Alembic |
| Database | Local PostgreSQL, full-text search via `tsvector` + GIN |
| Background jobs | Postgres-backed queue (`SKIP LOCKED`) + asyncio workers — no Redis |
| Frontend | React 19 + TypeScript + Vite, TanStack Router/Query, Tailwind v4 |
| Tooling | uv + ruff + pytest (backend), pnpm (frontend) |

## Layout

```
local-stack/
├── backend/    # FastAPI app — see backend/README.md
├── frontend/   # React SPA — see frontend/README.md
└── .claude/    # AI-assistant skills + reference docs
```

## Quickstart

Prereqs: PostgreSQL running locally, `uv`, `pnpm`.

```bash
# 1. Database
createdb localstack

# 2. Backend (port 8000)
cd backend
cp .env.example .env        # adjust DATABASE_URL if needed
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --port 8000

# 3. Frontend (port 5173, proxies /api to 8000)
cd frontend
pnpm install
pnpm dev
```

Open http://localhost:5173 — create a workspace and go.

## Features (Phase 1)

- Multi-workspace isolation (header-scoped, switchable)
- Notes, file uploads (auto text extraction), tasks, projects with goals
- Task board (inbox → planned → doing → review → done) with dependencies and blocking
- Universal full-text search across all content
- Dashboard: today's focus, overdue tasks, activity feed, counts
- Append-only activity log powering project timelines

Roadmap: automation engine, analytics, timeline view, notifications, backups, admin console.
