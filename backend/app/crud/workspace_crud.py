from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.workspace import Workspace
from app.schemas.workspace import WorkspaceCreate, WorkspaceUpdate


async def get_one(db: AsyncSession, id: UUID) -> Workspace | None:
    result = await db.execute(
        select(Workspace).where(Workspace.id == id, Workspace.is_deleted.is_(False))
    )
    return result.scalar_one_or_none()


async def get_by_name(db: AsyncSession, name: str) -> Workspace | None:
    result = await db.execute(
        select(Workspace).where(Workspace.name == name, Workspace.is_deleted.is_(False))
    )
    return result.scalar_one_or_none()


async def get_many(db: AsyncSession) -> list[Workspace]:
    result = await db.execute(
        select(Workspace).where(Workspace.is_deleted.is_(False))
    )
    return list(result.scalars().all())


async def create(db: AsyncSession, payload: WorkspaceCreate, storage_path: str) -> Workspace:
    obj = Workspace(
        name=payload.name,
        storage_path=storage_path,
        appearance=payload.appearance,
    )
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj


async def update_partial(
    db: AsyncSession, id: UUID, payload: WorkspaceUpdate
) -> Workspace | None:
    data = payload.model_dump(exclude_unset=True)
    if data:
        await db.execute(
            update(Workspace)
            .where(Workspace.id == id, Workspace.is_deleted.is_(False))
            .values(**data)
        )
    return await get_one(db, id)


async def soft_delete(db: AsyncSession, id: UUID) -> bool:
    obj = await get_one(db, id)
    if not obj:
        return False
    obj.soft_delete()
    await db.flush()
    return True
