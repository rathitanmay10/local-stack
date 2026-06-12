# API Endpoints Reference

All under `/api`. Workspace-scoped endpoints require `X-Workspace-Id` header (404 without it). Trailing slashes matter on collection routes.

## Health
- `GET /health` → `{status: "ok"}`

## Workspaces (global — no workspace header)
- `GET /workspaces/` → Workspace[]
- `POST /workspaces/` {name, storage_path?, appearance?} → 201 Workspace (409 duplicate name; creates docs/tasks/media/projects/backups dirs)
- `GET /workspaces/{id}` · `PATCH /workspaces/{id}` · `DELETE /workspaces/{id}` → 204 (soft)

## Notes
- `GET /notes/?skip=&limit=` → Note[] (updated_at desc)
- `POST /notes/` {title, body?} → 201
- `GET /notes/{id}` · `PATCH /notes/{id}` {title?, body?} · `DELETE /notes/{id}` → 204

## Files
- `POST /files/` multipart field `file` → 201 FileRead (enqueues extract_text job)
- `GET /files/?skip=&limit=` → FileRead[]
- `GET /files/{id}` · `GET /files/{id}/download` (bytes, original filename) · `DELETE /files/{id}` → 204 (disk bytes kept)

## Jobs (read-only)
- `GET /jobs/?status=` → JobRead[] · `GET /jobs/{id}`

## Tasks
- `GET /tasks/?status=&project_id=&due_before=&skip=&limit=` → TaskResponse[]
- `POST /tasks/` {title, description?, priority?, deadline?, project_id?} → 201
- `GET /tasks/{id}` · `PATCH /tasks/{id}` (no status here) · `DELETE /tasks/{id}` → 204
- `PATCH /tasks/{id}/status` {status} — 409 if blocked and target is doing/review/done
- `POST /tasks/{id}/dependencies/{depId}` — 400 self/cycle, 404 missing dep
- `DELETE /tasks/{id}/dependencies/{depId}`
- TaskResponse includes computed `is_blocked`, `depends_on_ids`

## Projects
- `GET /projects/?skip=&limit=` → ProjectResponse[]
- `POST /projects/` {name, description?, goals?: [{title, done}]} → 201
- `GET /projects/{id}` · `PATCH /projects/{id}` (send FULL goals array to change goals) · `DELETE /projects/{id}` → 204
- `GET /projects/{id}/timeline` → ActivityEntry[]

## Search
- `GET /search/?q=` → {notes[], files[], tasks[], projects[]} (websearch syntax OK, 10 per kind, ts_rank ordered)

## Dashboard
- `GET /dashboard/` → {overdue_tasks[], due_today[], recent_activity[], counts: {notes, files, tasks_open, tasks_done, projects}}
