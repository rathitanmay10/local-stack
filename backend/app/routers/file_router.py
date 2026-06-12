from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, UploadFile, status
from fastapi import Path as FPath
from fastapi.responses import FileResponse

from app.crud import file_crud
from app.dependencies.types import DbDep, WorkspaceDep
from app.schemas.file import FileRead
from app.services import file_service

router = APIRouter(prefix="/files", tags=["files"])

FileIdPath = Annotated[UUID, FPath()]
SkipQuery = Annotated[int, Query(ge=0)]
LimitQuery = Annotated[int, Query(ge=1, le=200)]


@router.post("/", status_code=status.HTTP_201_CREATED)
async def upload_file(
    file: UploadFile,
    db: DbDep,
    workspace: WorkspaceDep,
) -> FileRead:
    return await file_service.upload_file(db, file, workspace)


@router.get("/")
async def list_files(
    db: DbDep,
    workspace: WorkspaceDep,
    skip: SkipQuery = 0,
    limit: LimitQuery = 50,
) -> list[FileRead]:
    return await file_crud.get_many(db, workspace.id, skip=skip, limit=limit)


@router.get("/{file_id}")
async def get_file(
    file_id: FileIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> FileRead:
    row = await file_crud.get_one(db, file_id, workspace.id)
    if not row:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found")
    return row


@router.get("/{file_id}/download")
async def download_file(
    file_id: FileIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> FileResponse:
    row = await file_crud.get_one(db, file_id, workspace.id)
    if not row:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found")
    disk_path = file_service.resolve_disk_path(workspace, row)
    return FileResponse(path=str(disk_path), filename=row.original_name)


@router.delete("/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_file(
    file_id: FileIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> None:
    deleted = await file_service.delete_file(db, file_id, workspace)
    if not deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found")
