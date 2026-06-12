from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.note import Note
from app.schemas.note import NoteCreate, NoteUpdate


async def get_one(db: AsyncSession, id: UUID, workspace_id: UUID) -> Note | None:
    result = await db.execute(
        select(Note).where(
            Note.id == id,
            Note.workspace_id == workspace_id,
            Note.is_deleted.is_(False),
        )
    )
    return result.scalar_one_or_none()


async def get_many(
    db: AsyncSession,
    workspace_id: UUID,
    skip: int = 0,
    limit: int = 50,
) -> list[Note]:
    result = await db.execute(
        select(Note)
        .where(Note.workspace_id == workspace_id, Note.is_deleted.is_(False))
        .order_by(Note.updated_at.desc())
        .offset(skip)
        .limit(limit)
    )
    return list(result.scalars().all())


async def create(db: AsyncSession, payload: NoteCreate, workspace_id: UUID) -> Note:
    note = Note(**payload.model_dump(), workspace_id=workspace_id)
    db.add(note)
    await db.flush()
    await db.refresh(note)
    return note


async def update_partial(
    db: AsyncSession,
    id: UUID,
    workspace_id: UUID,
    payload: NoteUpdate,
) -> Note | None:
    await db.execute(
        update(Note)
        .where(
            Note.id == id,
            Note.workspace_id == workspace_id,
            Note.is_deleted.is_(False),
        )
        .values(**payload.model_dump(exclude_unset=True))
    )
    return await get_one(db, id, workspace_id)


async def soft_delete(db: AsyncSession, id: UUID, workspace_id: UUID) -> bool:
    note = await get_one(db, id, workspace_id)
    if not note:
        return False
    note.soft_delete()
    await db.flush()
    return True
