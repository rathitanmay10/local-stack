from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.enums import TaskStatus
from app.crud import activity_crud
from app.models.file import File
from app.models.note import Note
from app.models.project import Project
from app.models.task import Task
from app.schemas.dashboard import DashboardCounts, DashboardResponse
from app.schemas.project import ActivityEntry
from app.schemas.task import TaskResponse


async def get_dashboard(db: AsyncSession, workspace_id: UUID) -> DashboardResponse:
    now = datetime.now(tz=UTC)
    today_end = now.replace(hour=23, minute=59, second=59, microsecond=999999)

    overdue_result = await db.execute(
        select(Task)
        .where(
            Task.workspace_id == workspace_id,
            Task.is_deleted.is_(False),
            Task.deadline < now,
            Task.status != TaskStatus.DONE,
        )
        .order_by(Task.deadline.asc())
        .limit(20)
    )
    overdue_tasks = [TaskResponse.model_validate(row) for row in overdue_result.scalars().all()]

    due_today_result = await db.execute(
        select(Task)
        .where(
            Task.workspace_id == workspace_id,
            Task.is_deleted.is_(False),
            Task.deadline >= now,
            Task.deadline <= today_end,
            Task.status != TaskStatus.DONE,
        )
        .order_by(Task.deadline.asc())
        .limit(20)
    )
    due_today = [TaskResponse.model_validate(row) for row in due_today_result.scalars().all()]

    activity_rows = await activity_crud.list_recent(db, workspace_id, 15)
    recent_activity = [ActivityEntry.model_validate(row) for row in activity_rows]

    notes_count_result = await db.execute(
        select(func.count())
        .select_from(Note)
        .where(Note.workspace_id == workspace_id, Note.is_deleted.is_(False))
    )
    notes_count: int = notes_count_result.scalar_one()

    files_count_result = await db.execute(
        select(func.count())
        .select_from(File)
        .where(File.workspace_id == workspace_id, File.is_deleted.is_(False))
    )
    files_count: int = files_count_result.scalar_one()

    projects_count_result = await db.execute(
        select(func.count())
        .select_from(Project)
        .where(Project.workspace_id == workspace_id, Project.is_deleted.is_(False))
    )
    projects_count: int = projects_count_result.scalar_one()

    tasks_open_result = await db.execute(
        select(func.count())
        .select_from(Task)
        .where(
            Task.workspace_id == workspace_id,
            Task.is_deleted.is_(False),
            Task.status != TaskStatus.DONE,
        )
    )
    tasks_open: int = tasks_open_result.scalar_one()

    tasks_done_result = await db.execute(
        select(func.count())
        .select_from(Task)
        .where(
            Task.workspace_id == workspace_id,
            Task.is_deleted.is_(False),
            Task.status == TaskStatus.DONE,
        )
    )
    tasks_done: int = tasks_done_result.scalar_one()

    counts = DashboardCounts(
        notes=notes_count,
        files=files_count,
        tasks_open=tasks_open,
        tasks_done=tasks_done,
        projects=projects_count,
    )

    return DashboardResponse(
        overdue_tasks=overdue_tasks,
        due_today=due_today,
        recent_activity=recent_activity,
        counts=counts,
    )
