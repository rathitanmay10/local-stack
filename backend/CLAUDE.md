# Backend Instructions

Use the `fastapi` skill for all backend code — it is the canonical convention source. Quick reminders:

- `Annotated` for every param/dep; never default-value style; no `...` defaults; explicit return types.
- Every workspace-scoped query: `.where(Model.workspace_id == workspace_id, Model.is_deleted.is_(False))`. No exceptions — missing either is a data-leak bug.
- CRUD (`app/crud/`): `flush()` + `refresh()`, never `commit()`. Services (`app/services/`) own the commit and log to `activity_crud` before committing.
- Routers stay thin: reads may call crud, writes call services, raise `HTTPException(404)` on missing.
- Self-referential/relationship access in async: eager-load (`lazy="selectin"` + `join_depth` or explicit `selectinload`). Never traverse ORM relationships in loops for graph walks — query the association table (see `_creates_cycle` in `app/services/task_service.py`).
- New model checklist: inherit mixins from `models/base.py`, add import to `models/__init__.py`, autogenerate migration; if searchable, add `search_vector` column + trigger/GIN in the migration (pattern: `.claude/docs/architecture.md`).
- Heavy/blocking work → enqueue via `job_crud.enqueue`, process in `app/workers/processors.py` (`@processor("kind")`, flush not commit — runner commits).
- Lint with `uv run ruff check app/` before finishing. Don't run pytest — suggest it.
