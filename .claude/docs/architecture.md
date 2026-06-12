# LocalStack Architecture Reference

Deep reference — read on demand, not preloaded.

## Data model

All ids are UUIDv4 (client-generated via `uuid.uuid4` default). All tables get `created_at`/`updated_at` (server-side `now()`).

| Table | Mixins | Notable columns |
|---|---|---|
| workspaces | Timestamp, SoftDelete | name (unique), storage_path, appearance |
| notes | Timestamp, SoftDelete, WorkspaceScoped | title, body, search_vector |
| files | Timestamp, SoftDelete, WorkspaceScoped | original_name, stored_name, mime_type, size_bytes, relative_path, extracted_text, search_vector |
| tasks | Timestamp, SoftDelete, WorkspaceScoped | title, description, status, priority, deadline, project_id (FK, SET NULL), search_vector |
| task_dependencies | — | (task_id, depends_on_id) composite PK, both FK→tasks CASCADE |
| projects | Timestamp, SoftDelete, WorkspaceScoped | name, description, goals (JSONB list of {title, done}), search_vector |
| activities | Timestamp, WorkspaceScoped | entity_kind, entity_id, action, detail (JSONB) — append-only, NO soft-delete |
| jobs | Timestamp, WorkspaceScoped | kind, status, payload (JSONB), error, started_at, finished_at — NO soft-delete |

Mixins in `backend/app/models/base.py`: `TimestampMixin`, `SoftDeleteMixin` (`is_deleted`, `deleted_at`, `.soft_delete()`, `.restore()`), `WorkspaceScopedMixin` (`workspace_id` FK→workspaces CASCADE, indexed).

Enums in `backend/app/core/enums.py` (StrEnum): TaskStatus (inbox/planned/doing/review/done), TaskPriority (low/medium/high/urgent), JobStatus (pending/running/done/failed), EntityKind (note/file/task/project/workspace).

## Task dependency semantics

- `task_dependencies` edge (A→B) means "A depends on B".
- A task is **blocked** when any non-deleted dependency has status != done. `is_blocked` is computed in `task_service.to_response`, not stored.
- Moving a blocked task to doing/review/done → 409.
- Adding an edge runs async BFS over the edge table (`_creates_cycle` in task_service) — cycle → 400. Never walk ORM relationships for graph traversal (async lazy-load explodes); query `task_dependencies` directly.
- `depends_on` relationship uses `lazy="selectin", join_depth=1` — first level eager-loads, enough for `to_response`.

## Full-text search

Each searchable table has `search_vector tsvector` + GIN index, maintained by a Postgres trigger created in the initial migration (`backend/alembic/versions/e05cbc60a9cc_*.py`):

```sql
CREATE FUNCTION {table}_search_vector_update() RETURNS trigger AS $$
BEGIN
    NEW.search_vector := to_tsvector('english', coalesce(NEW.col1, '') || ' ' || coalesce(NEW.col2, ''));
    RETURN NEW;
END; $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_{table}_search_vector BEFORE INSERT OR UPDATE ON {table}
FOR EACH ROW EXECUTE FUNCTION {table}_search_vector_update();
CREATE INDEX ix_{table}_search_vector ON {table} USING gin (search_vector);
```

Indexed columns: notes(title, body), files(original_name, extracted_text), tasks(title, description), projects(name, description).

Query side (`search_service`): `websearch_to_tsquery('english', q)` matched with `.op("@@")`, ranked by `ts_rank`, limit per kind. Adding a new searchable model = column + trigger + GIN in migration + a block in `search_service.search`.

## Background jobs pipeline

1. Service inserts `Job(kind, payload, workspace_id, status=pending)` via `job_crud.enqueue` and commits with the triggering entity.
2. Worker loop (`app/workers/runner.py`, started in FastAPI lifespan, poll interval from settings) claims one job: `SELECT ... WHERE status='pending' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED`, sets running, commits.
3. Dispatches to processor registered via `@processor("kind")` in `app/workers/processors.py`. Processor gets (session, job), mutates rows, `flush()`es — the runner commits, sets done/failed + error + finished_at.
4. Blocking work inside processors goes through `asyncio.to_thread`.

Current processors: `extract_text` (text/* and application/json files → `files.extracted_text`, capped 500k chars; trigger then re-indexes search_vector).

## File storage

Disk layout per workspace (`workspaces.storage_path`): `docs/`, `tasks/`, `media/`, `projects/`, `backups/`. Uploads land in `media/` (image|audio|video mime) or `docs/` (rest) as `{uuid4hex}_{sanitized_name}`. DB stores `relative_path` only. Download resolves via `file_service.resolve_disk_path` which enforces the resolved path stays inside storage_path (traversal guard). Soft-deleting a file row keeps disk bytes.

## Activity log

Every mutating service logs to `activities` before commit (`activity_crud.log`). Action naming: `{entity}.{verb}` — note.created, task.status_changed (detail: {from, to}), task.dependency_added, file.uploaded, workspace.created, etc. Powers: dashboard recent-activity, project timeline (filter entity_kind=project, entity_id), future analytics/timeline views.

## Workspace switching (frontend)

Active id persisted in localStorage (`localstack.activeWorkspaceId`), injected as `X-Workspace-Id` by `shared/api/client.ts`. `WorkspaceProvider.switchTo` calls `queryClient.invalidateQueries()` — all workspace-scoped caches refetch. Backend resolves header via `get_active_workspace` (404 on missing/unknown — never 403, avoids existence leak).
