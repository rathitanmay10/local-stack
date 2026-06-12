from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.enums import JobStatus
from app.models.job import Job


async def enqueue(
    db: AsyncSession,
    *,
    kind: str,
    payload: dict,
    workspace_id: UUID,
) -> Job:
    obj = Job(
        kind=kind,
        payload=payload,
        workspace_id=workspace_id,
        status=JobStatus.PENDING,
    )
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj


async def get_many(
    db: AsyncSession,
    workspace_id: UUID,
    status: JobStatus | None = None,
    limit: int = 50,
) -> list[Job]:
    stmt = (
        select(Job)
        .where(Job.workspace_id == workspace_id)
        .order_by(Job.created_at.desc())
        .limit(limit)
    )
    if status is not None:
        stmt = stmt.where(Job.status == status)
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def get_one(db: AsyncSession, id: UUID, workspace_id: UUID) -> Job | None:
    result = await db.execute(
        select(Job).where(Job.id == id, Job.workspace_id == workspace_id)
    )
    return result.scalar_one_or_none()
