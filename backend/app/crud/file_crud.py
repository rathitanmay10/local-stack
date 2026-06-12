from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.file import File


async def get_one(db: AsyncSession, id: UUID, workspace_id: UUID) -> File | None:
    result = await db.execute(
        select(File).where(
            File.id == id,
            File.workspace_id == workspace_id,
            File.is_deleted.is_(False),
        )
    )
    return result.scalar_one_or_none()


async def get_many(
    db: AsyncSession,
    workspace_id: UUID,
    skip: int = 0,
    limit: int = 50,
) -> list[File]:
    result = await db.execute(
        select(File)
        .where(File.workspace_id == workspace_id, File.is_deleted.is_(False))
        .order_by(File.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    return list(result.scalars().all())


async def create(
    db: AsyncSession,
    *,
    workspace_id: UUID,
    original_name: str,
    stored_name: str,
    mime_type: str,
    size_bytes: int,
    relative_path: str,
) -> File:
    obj = File(
        workspace_id=workspace_id,
        original_name=original_name,
        stored_name=stored_name,
        mime_type=mime_type,
        size_bytes=size_bytes,
        relative_path=relative_path,
    )
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    return obj


async def soft_delete(db: AsyncSession, id: UUID, workspace_id: UUID) -> bool:
    obj = await get_one(db, id, workspace_id)
    if not obj:
        return False
    obj.soft_delete()
    await db.flush()
    return True
