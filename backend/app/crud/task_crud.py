from datetime import datetime
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.enums import TaskStatus
from app.models.task import Task
from app.schemas.task import TaskCreate, TaskUpdate


async def get_one(db: AsyncSession, id: UUID, workspace_id: UUID) -> Task | None:
    result = await db.execute(
        select(Task).where(
            Task.id == id,
            Task.workspace_id == workspace_id,
            Task.is_deleted.is_(False),
        )
    )
    return result.scalar_one_or_none()


async def get_many(
    db: AsyncSession,
    workspace_id: UUID,
    status: TaskStatus | None = None,
    project_id: UUID | None = None,
    due_before: datetime | None = None,
    skip: int = 0,
    limit: int = 50,
) -> list[Task]:
    stmt = (
        select(Task)
        .where(Task.workspace_id == workspace_id, Task.is_deleted.is_(False))
        .order_by(Task.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    if status is not None:
        stmt = stmt.where(Task.status == status)
    if project_id is not None:
        stmt = stmt.where(Task.project_id == project_id)
    if due_before is not None:
        stmt = stmt.where(Task.deadline <= due_before)
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def create(db: AsyncSession, payload: TaskCreate, workspace_id: UUID) -> Task:
    task = Task(**payload.model_dump(), workspace_id=workspace_id)
    db.add(task)
    await db.flush()
    await db.refresh(task)
    return task


async def update_partial(
    db: AsyncSession,
    id: UUID,
    workspace_id: UUID,
    payload: TaskUpdate,
) -> Task | None:
    data = payload.model_dump(exclude_unset=True)
    # status changes are managed exclusively by service.change_status
    data.pop("status", None)
    if data:
        await db.execute(
            update(Task)
            .where(
                Task.id == id,
                Task.workspace_id == workspace_id,
                Task.is_deleted.is_(False),
            )
            .values(**data)
        )
    return await get_one(db, id, workspace_id)


async def soft_delete(db: AsyncSession, id: UUID, workspace_id: UUID) -> bool:
    task = await get_one(db, id, workspace_id)
    if not task:
        return False
    task.soft_delete()
    await db.flush()
    return True
