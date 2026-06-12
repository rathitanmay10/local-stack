---
name: fastapi
description: FastAPI best practices for LocalStack (local-first knowledge/productivity platform). Covers Pydantic V2, async SQLAlchemy + asyncpg, dependency injection, routing, error handling, workspace scoping, soft-delete, Postgres full-text search, and background jobs. Use when writing or reviewing any FastAPI code.
---

# FastAPI — LocalStack

Canonical skill for LocalStack. Async SQLAlchemy 2 + asyncpg + Pydantic V2 + FastAPI patterns only.

LocalStack is a **local-first, single-user** app: no auth, no tenants, no roles. The isolation unit is the **workspace** — every piece of content (note, file, task, project, link) belongs to exactly one workspace.

## Stack Context

- Python 3.12+, managed with `uv` (deps, venv, scripts); lint/format with `ruff`; tests with `pytest`
- PostgreSQL running locally (no Docker requirement), driver `asyncpg`
- Migrations with Alembic
- Full-text search with Postgres `tsvector` + GIN — no external search engine
- Background processing (extraction, OCR, tagging) via a Postgres-backed `jobs` table + asyncio workers — no Redis/Celery

## Dependency Type Aliases

Project aliases live in `app/dependencies/types.py` — import from there, do not redeclare:

```python
from app.dependencies.types import (
    DbDep,           # Annotated[AsyncSession, Depends(get_db)]
    WorkspaceDep,    # Annotated[Workspace, Depends(get_active_workspace)] — resolved from X-Workspace-Id header, 404 if missing/unknown
    SettingsDep,     # Annotated[Settings, Depends(get_settings)] — pydantic-settings, cached
)
```

For custom aliases in a router file:

```python
from typing import Annotated
from fastapi import Path, Query

ItemIdPath = Annotated[UUID, Path()]
PaginationLimit = Annotated[int, Query(ge=1, le=100)]
```

## Annotated — Always

Use `Annotated` for all param and dep declarations. Never use the default-value style.

```python
# Correct
async def endpoint(item_id: Annotated[UUID, Path()], db: DbDep): ...

# DO NOT DO THIS
async def endpoint(item_id: UUID = Path()): ...
```

## No Ellipsis

Do not use `...` as a default in path operations or Pydantic models.

```python
# DO NOT DO THIS
class Note(BaseModel):
    title: str = ...
    body: str = Field(..., min_length=1)

# Correct
class Note(BaseModel):
    title: str
    body: str = Field(min_length=1)
```

## Return Types

Always declare a return type. Pydantic serializes on the Rust side — skip `ORJSONResponse`.

```python
@router.get("/{note_id}")
async def get_note(note_id: Annotated[UUID, Path()], db: DbDep, workspace: WorkspaceDep) -> NoteResponse:
    ...
```

Use `response_model=` only when the actual return type differs from the serialized shape.

## Router Setup

Put prefix, tags, and shared deps on the router — not in `include_router()`.

```python
from fastapi import APIRouter

router = APIRouter(
    prefix="/notes",
    tags=["notes"],
)

# In main.py
app.include_router(router, prefix="/api")
```

All API routes mount under `/api`; the Vite-built frontend is served as static files at `/`.

## One HTTP Operation Per Function

```python
@router.get("/")
async def list_notes(db: DbDep, workspace: WorkspaceDep) -> list[NoteResponse]: ...

@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_note(payload: NoteCreate, db: DbDep, workspace: WorkspaceDep) -> NoteResponse: ...
```

Never use `@router.api_route(methods=["GET", "POST"])`.

## Async vs Sync

Use `async def` only when the body calls awaitable code. Default to `def` when unsure — FastAPI runs it in a threadpool.

```python
# async: calls await
@router.get("/notes")
async def list_notes(db: DbDep, workspace: WorkspaceDep) -> list[NoteResponse]:
    return await note_service.list_notes(db, workspace.id)

# sync: pure CPU / blocking lib (e.g. OCR, PDF parsing in a worker helper)
def extract_pdf_text(path: Path) -> ExtractedDoc:
    return pdf_lib.parse(path)
```

Never call blocking code inside `async def` — it blocks the event loop. Heavy extraction (OCR, PDF parsing) belongs in background jobs, not request handlers; if a handler must call a blocking helper, use `run_in_threadpool`.

## Error Handling Style

Guard clauses at entry. Early returns for error conditions. Happy path last.

```python
from fastapi import HTTPException, status

@router.get("/{note_id}")
async def get_note(
    note_id: Annotated[UUID, Path()],
    db: DbDep,
    workspace: WorkspaceDep,
) -> NoteResponse:
    note = await note_crud.get_one(db, note_id, workspace_id=workspace.id)
    if not note:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found")
    return note
```

Use `HTTPException` for expected errors. Let unexpected exceptions propagate to global handlers.

## Workspace Scoping — Always Filter by workspace_id

Every query on a workspace-scoped model must filter by `workspace_id`. Never query without it — content from one workspace must never surface in another (workspaces are isolated environments: Personal, College, Research, ...).

```python
# Correct
result = await db.execute(
    select(Note)
    .where(Note.workspace_id == workspace_id, Note.is_deleted.is_(False))
)

# WRONG — leaks content across workspaces
result = await db.execute(select(Note))
```

Workspace-scoped models: notes, files, images, links, voice notes, tasks, projects, tags, relationships, activity entries, jobs. Not scoped: `Workspace` itself and global app settings.

The active workspace comes from the `X-Workspace-Id` header via `get_active_workspace` (returns 404 for unknown ids). Routers never read the header directly — always go through `WorkspaceDep`.

## Soft Delete — Always Filter

Workspace content models inherit `SoftDeleteMixin` (`is_deleted`, `deleted_at`, `.soft_delete()`, `.restore()`). Soft delete powers the trash, restore, and timeline/history features — hard deletes destroy activity history.

Always filter `is_deleted.is_(False)` in queries. Never use `== False` (SQLAlchemy warning).

```python
# Correct
.where(Model.workspace_id == workspace_id, Model.is_deleted.is_(False))

# WRONG — silently returns trashed records
.where(Model.workspace_id == workspace_id)
```

To delete: call `.soft_delete()` on the instance, then `flush()` in CRUD and `commit()` in service. Hard-delete only for models inheriting `BaseWithoutSoftDelete` (e.g. `Job`, ephemeral logs).

## Transaction Boundary: CRUD vs Service

- **CRUD** (`app/crud/`): DB queries only. Use `flush()` + `refresh()` — no `commit()`.
- **Service** (`app/services/`): Owns the transaction. Call `await db.commit()` here. Cross-entity flows (e.g. "upload file → create document → enqueue extraction job → log activity") live in one service function under one commit.

```python
# crud/note_crud.py
async def create_note(db: AsyncSession, payload: NoteCreate, workspace_id: UUID) -> Note:
    obj = Note(**payload.model_dump(), workspace_id=workspace_id)
    db.add(obj)
    await db.flush()   # write to DB within transaction, get generated ID back
    await db.refresh(obj)
    return obj

# services/note_service.py
async def create_note(db: AsyncSession, payload: NoteCreate, workspace_id: UUID) -> Note:
    note = await note_crud.create_note(db, payload, workspace_id)
    await activity_crud.log(db, workspace_id, action="note.created", entity_id=note.id)
    await db.commit()  # service owns the commit
    return note
```

## Pydantic V2

Always use V2 syntax.

```python
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from typing import Self

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None  # X | None, not Optional[X]
    priority: TaskPriority = TaskPriority.MEDIUM
    deadline: datetime | None = None

    @model_validator(mode="after")
    def deadline_in_future(self) -> Self:
        if self.deadline and self.deadline < datetime.now(tz=UTC):
            raise ValueError("Deadline must be in the future")
        return self

class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # not orm_mode / not dict literal

    id: UUID
    title: str
    status: TaskStatus
    priority: TaskPriority
    deadline: datetime | None = None
```

| V1 | V2 |
|----|-----|
| `@validator` | `@field_validator` |
| `@root_validator` | `@model_validator` |
| `class Config` | `model_config = ConfigDict(...)` |
| `orm_mode = True` | `from_attributes = True` |
| `Optional[X]` | `X \| None` |
| `.dict()` | `.model_dump()` |
| `.parse_obj()` | `.model_validate()` |

## Async SQLAlchemy CRUD Patterns

```python
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from uuid import UUID

async def get_one(db: AsyncSession, id: UUID, workspace_id: UUID) -> Model | None:
    result = await db.execute(
        select(Model).where(Model.id == id, Model.workspace_id == workspace_id, Model.is_deleted.is_(False))
    )
    return result.scalar_one_or_none()

async def get_many(
    db: AsyncSession, workspace_id: UUID, skip: int = 0, limit: int = 100
) -> list[Model]:
    result = await db.execute(
        select(Model)
        .where(Model.workspace_id == workspace_id, Model.is_deleted.is_(False))
        .offset(skip).limit(limit)
    )
    return list(result.scalars().all())

async def create(db: AsyncSession, payload: CreateSchema, workspace_id: UUID) -> Model:
    obj = Model(**payload.model_dump(), workspace_id=workspace_id)
    db.add(obj)
    await db.flush()    # gets generated ID; service layer calls commit()
    await db.refresh(obj)
    return obj

async def update_partial(
    db: AsyncSession, id: UUID, workspace_id: UUID, payload: UpdateSchema
) -> Model | None:
    await db.execute(
        update(Model)
        .where(Model.id == id, Model.workspace_id == workspace_id, Model.is_deleted.is_(False))
        .values(**payload.model_dump(exclude_unset=True))
    )
    return await get_one(db, id, workspace_id)

async def soft_delete(db: AsyncSession, id: UUID, workspace_id: UUID) -> bool:
    obj = await get_one(db, id, workspace_id)
    if not obj:
        return False
    obj.soft_delete()
    await db.flush()
    return True
```

Eager-load relationships — lazy loading throws in async:
```python
result = await db.execute(
    select(Project).options(selectinload(Project.tasks)).where(
        Project.id == project_id, Project.workspace_id == workspace_id, Project.is_deleted.is_(False)
    )
)
```

| Operation | Method |
|-----------|--------|
| Single row | `result.scalar_one_or_none()` |
| Many rows | `result.scalars().all()` |
| Eager load | `.options(selectinload(...))` |
| Partial update | `model_dump(exclude_unset=True)` |
| Soft delete | `.soft_delete()` then `flush()` |
| Commit | service layer — never in CRUD |

## Full-Text Search (Postgres)

Universal search runs on a `search_vector tsvector` column per searchable model, maintained by a DB trigger (defined in Alembic migrations), indexed with GIN. Query with `websearch_to_tsquery` — it tolerates raw user input safely.

```python
from sqlalchemy import func

async def search_notes(db: AsyncSession, workspace_id: UUID, query: str) -> list[Note]:
    tsquery = func.websearch_to_tsquery("english", query)
    result = await db.execute(
        select(Note)
        .where(
            Note.workspace_id == workspace_id,
            Note.is_deleted.is_(False),
            Note.search_vector.op("@@")(tsquery),
        )
        .order_by(func.ts_rank(Note.search_vector, tsquery).desc())
        .limit(20)
    )
    return list(result.scalars().all())
```

Universal search fans out across entity types in `search_service` and returns grouped results — never build one mega-UNION in a router.

## Background Jobs

Heavy processing (text extraction, OCR, tagging, thumbnailing) never runs in a request handler. Pattern:

1. Handler/service inserts a `Job` row (`status=pending`, `kind`, `payload` JSONB, `workspace_id`) and commits.
2. An asyncio worker loop (started in the FastAPI lifespan) claims jobs with `SELECT ... FOR UPDATE SKIP LOCKED`, runs the processor, updates `status` to `done`/`failed` with `error` text.
3. Blocking processors run via `asyncio.to_thread`.

No Redis, no Celery — the `jobs` table is also what the Admin Console's job tracking reads.

```python
# services/file_service.py — enqueue, don't process
async def upload_file(db: AsyncSession, upload: UploadFile, workspace_id: UUID) -> File:
    file = await file_crud.create(db, upload, workspace_id)
    await job_crud.enqueue(db, kind="extract_text", payload={"file_id": str(file.id)}, workspace_id=workspace_id)
    await db.commit()
    return file
```

## File Storage

Binary content (PDFs, images, voice notes) lives on disk under the workspace's storage location (`<storage_root>/media/...`, `<storage_root>/docs/...`); Postgres stores metadata + relative paths only. Never store file bytes in the DB. Always resolve paths through the workspace's `storage_root` — never trust client-supplied absolute paths (path traversal).

## RORO — Receive Object, Return Object

Functions receive structured input (Pydantic model or schema) and return structured output. Avoid raw dicts as function params or return values.

```python
# Correct
async def create_task(db: AsyncSession, payload: TaskCreate, workspace_id: UUID) -> Task: ...

# Avoid
async def create_task(db: AsyncSession, data: dict) -> dict: ...
```

## Dependency Injection

See [dependencies reference](references/dependencies.md) for `yield`/scope patterns and class deps.

## Streaming

See [streaming reference](references/streaming.md) for JSON Lines, SSE, and byte streaming. SSE is the transport for the Notification Center and live job-status updates.

## Naming Conventions

- Files/dirs: `snake_case` (e.g. `routers/task_router.py`, `crud/note_crud.py`, `services/search_service.py`)
- Boolean vars: auxiliary verb prefix (`is_active`, `has_dependencies`, `can_start`)
- Functions: verb-noun (`get_note`, `create_task`, `enqueue_job`)
- Type aliases for deps: PascalCase (`DbDep`, `WorkspaceDep`, `SettingsDep`)
- Enums: `TaskStatus` (INBOX/PLANNED/DOING/REVIEW/DONE), `TaskPriority`, `JobStatus` — string-valued enums stored as Postgres enums
