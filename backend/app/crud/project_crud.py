import uuid

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate


async def get_one(db: AsyncSession, id: uuid.UUID, workspace_id: uuid.UUID) -> Project | None:
    result = await db.execute(
        select(Project).where(
            Project.id == id,
            Project.workspace_id == workspace_id,
            Project.is_deleted.is_(False),
        )
    )
    return result.scalar_one_or_none()


async def get_many(
    db: AsyncSession,
    workspace_id: uuid.UUID,
    skip: int = 0,
    limit: int = 50,
) -> list[Project]:
    result = await db.execute(
        select(Project)
        .where(Project.workspace_id == workspace_id, Project.is_deleted.is_(False))
        .order_by(Project.updated_at.desc())
        .offset(skip)
        .limit(limit)
    )
    return list(result.scalars().all())


async def create(
    db: AsyncSession,
    payload: ProjectCreate,
    workspace_id: uuid.UUID,
) -> Project:
    obj = Project(
        name=payload.name,
        description=payload.description,
        goals=[g.model_dump() for g in payload.goals],
        workspace_id=workspace_id,
    )
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj


async def update_partial(
    db: AsyncSession,
    id: uuid.UUID,
    workspace_id: uuid.UUID,
    payload: ProjectUpdate,
) -> Project | None:
    data = payload.model_dump(exclude_unset=True)
    if "goals" in data and data["goals"] is not None:
        data["goals"] = [g.model_dump() for g in payload.goals]  # type: ignore[union-attr]

    if data:
        await db.execute(
            update(Project)
            .where(
                Project.id == id,
                Project.workspace_id == workspace_id,
                Project.is_deleted.is_(False),
            )
            .values(**data)
        )
    return await get_one(db, id, workspace_id)


async def soft_delete(
    db: AsyncSession,
    id: uuid.UUID,
    workspace_id: uuid.UUID,
) -> bool:
    obj = await get_one(db, id, workspace_id)
    if not obj:
        return False
    obj.soft_delete()
    await db.flush()
    return True
