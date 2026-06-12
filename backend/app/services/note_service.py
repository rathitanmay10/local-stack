from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.enums import EntityKind
from app.crud import activity_crud, note_crud
from app.models.note import Note
from app.schemas.note import NoteCreate, NoteUpdate


async def create(db: AsyncSession, payload: NoteCreate, workspace_id: UUID) -> Note:
    note = await note_crud.create(db, payload, workspace_id)
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.NOTE,
        entity_id=note.id,
        action="note.created",
    )
    await db.commit()
    await db.refresh(note)
    return note


async def update(
    db: AsyncSession, id: UUID, workspace_id: UUID, payload: NoteUpdate
) -> Note | None:
    note = await note_crud.update_partial(db, id, workspace_id, payload)
    if not note:
        return None
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.NOTE,
        entity_id=note.id,
        action="note.updated",
    )
    await db.commit()
    await db.refresh(note)
    return note


async def delete(db: AsyncSession, id: UUID, workspace_id: UUID) -> bool:
    deleted = await note_crud.soft_delete(db, id, workspace_id)
    if not deleted:
        return False
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.NOTE,
        entity_id=id,
        action="note.deleted",
    )
    await db.commit()
    return True
