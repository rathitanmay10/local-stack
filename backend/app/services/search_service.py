from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.file import File
from app.models.note import Note
from app.models.project import Project
from app.models.task import Task
from app.schemas.file import FileRead
from app.schemas.note import NoteResponse
from app.schemas.project import ProjectResponse
from app.schemas.search import SearchResults
from app.schemas.task import TaskResponse


async def search(
    db: AsyncSession,
    workspace_id: UUID,
    query: str,
    limit_per_kind: int = 10,
) -> SearchResults:
    notes_tsquery = func.websearch_to_tsquery("english", query)
    notes_result = await db.execute(
        select(Note)
        .where(
            Note.workspace_id == workspace_id,
            Note.is_deleted.is_(False),
            Note.search_vector.op("@@")(notes_tsquery),
        )
        .order_by(func.ts_rank(Note.search_vector, notes_tsquery).desc())
        .limit(limit_per_kind)
    )
    notes = [NoteResponse.model_validate(row) for row in notes_result.scalars().all()]

    files_tsquery = func.websearch_to_tsquery("english", query)
    files_result = await db.execute(
        select(File)
        .where(
            File.workspace_id == workspace_id,
            File.is_deleted.is_(False),
            File.search_vector.op("@@")(files_tsquery),
        )
        .order_by(func.ts_rank(File.search_vector, files_tsquery).desc())
        .limit(limit_per_kind)
    )
    files = [FileRead.model_validate(row) for row in files_result.scalars().all()]

    tasks_tsquery = func.websearch_to_tsquery("english", query)
    tasks_result = await db.execute(
        select(Task)
        .where(
            Task.workspace_id == workspace_id,
            Task.is_deleted.is_(False),
            Task.search_vector.op("@@")(tasks_tsquery),
        )
        .order_by(func.ts_rank(Task.search_vector, tasks_tsquery).desc())
        .limit(limit_per_kind)
    )
    tasks = [TaskResponse.model_validate(row) for row in tasks_result.scalars().all()]

    projects_tsquery = func.websearch_to_tsquery("english", query)
    projects_result = await db.execute(
        select(Project)
        .where(
            Project.workspace_id == workspace_id,
            Project.is_deleted.is_(False),
            Project.search_vector.op("@@")(projects_tsquery),
        )
        .order_by(func.ts_rank(Project.search_vector, projects_tsquery).desc())
        .limit(limit_per_kind)
    )
    projects = [ProjectResponse.model_validate(row) for row in projects_result.scalars().all()]

    return SearchResults(notes=notes, files=files, tasks=tasks, projects=projects)
