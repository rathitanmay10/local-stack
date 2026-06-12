from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Path, Query, status

from app.crud import note_crud
from app.dependencies.types import DbDep, WorkspaceDep
from app.schemas.note import NoteCreate, NoteResponse, NoteUpdate
from app.services import note_service

router = APIRouter(prefix="/notes", tags=["notes"])

NoteIdPath = Annotated[UUID, Path()]
SkipQuery = Annotated[int, Query(ge=0)]
LimitQuery = Annotated[int, Query(ge=1, le=100)]


@router.get("/")
async def list_notes(
    db: DbDep,
    workspace: WorkspaceDep,
    skip: SkipQuery = 0,
    limit: LimitQuery = 50,
) -> list[NoteResponse]:
    return await note_crud.get_many(db, workspace.id, skip=skip, limit=limit)


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_note(
    payload: NoteCreate,
    db: DbDep,
    workspace: WorkspaceDep,
) -> NoteResponse:
    return await note_service.create(db, payload, workspace.id)


@router.get("/{note_id}")
async def get_note(
    note_id: NoteIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> NoteResponse:
    note = await note_crud.get_one(db, note_id, workspace.id)
    if not note:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found")
    return note


@router.patch("/{note_id}")
async def update_note(
    note_id: NoteIdPath,
    payload: NoteUpdate,
    db: DbDep,
    workspace: WorkspaceDep,
) -> NoteResponse:
    note = await note_service.update(db, note_id, workspace.id, payload)
    if not note:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found")
    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(
    note_id: NoteIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> None:
    deleted = await note_service.delete(db, note_id, workspace.id)
    if not deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found")
