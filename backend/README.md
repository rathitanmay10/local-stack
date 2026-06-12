# LocalStack Backend

FastAPI + async SQLAlchemy 2 + PostgreSQL. Python 3.12, managed with `uv`.

## Setup

```bash
createdb localstack
cp .env.example .env     # DATABASE_URL, STORAGE_ROOT
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --port 8000
```

API docs at http://localhost:8000/docs once running.

## Structure

```
app/
├── main.py          # app factory, lifespan (starts job worker), router registration
├── core/            # config (pydantic-settings), db engine/session, enums
├── dependencies/    # DbDep, WorkspaceDep (X-Workspace-Id header), SettingsDep
├── models/          # SQLAlchemy models; base.py has Base + mixins
├── schemas/         # Pydantic V2 request/response models
├── crud/            # DB queries — flush/refresh only, never commit
├── services/        # business logic — owns transactions (commit)
├── routers/         # thin HTTP layer, mounted under /api
└── workers/         # background job loop (SKIP LOCKED) + processors
```

Layering: `routers → services → crud → models`. Dependencies point inward only.

## Key mechanics

- **Workspace scoping**: all content rows carry `workspace_id`; active workspace comes from the `X-Workspace-Id` header.
- **Soft delete**: content models have `is_deleted`/`deleted_at`; queries always filter.
- **Search**: `search_vector tsvector` columns maintained by DB triggers (created in migrations), GIN-indexed, queried with `websearch_to_tsquery`.
- **Jobs**: rows in `jobs` table; asyncio worker claims with `FOR UPDATE SKIP LOCKED`. Processors register via `@processor("kind")` in `app/workers/processors.py`.
- **Files**: bytes on disk under the workspace's `storage_path`; DB stores metadata + relative path.

## Dev

```bash
uv run ruff check app/    # lint
uv run ruff format app/   # format
uv run pytest             # tests
uv run alembic revision --autogenerate -m "msg"   # new migration
```
