import asyncio
from pathlib import Path
from uuid import UUID, uuid4

import aiofiles
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.enums import EntityKind
from app.crud import activity_crud, file_crud, job_crud
from app.models.file import File
from app.models.workspace import Workspace

_CHUNK = 1024 * 1024  # 1 MiB


def _sanitize_filename(name: str) -> str:
    """Strip path separators so client-supplied names can't escape the target dir."""
    return Path(name).name.replace("/", "_").replace("\\", "_") or "upload"


def _subdir(mime_type: str) -> str:
    if mime_type.startswith(("image/", "audio/", "video/")):
        return "media"
    return "docs"


async def upload_file(db: AsyncSession, upload: UploadFile, workspace: Workspace) -> File:
    safe_original = _sanitize_filename(upload.filename or "upload")
    stored_name = f"{uuid4().hex}_{safe_original}"
    mime = upload.content_type or "application/octet-stream"
    subdir = _subdir(mime)

    dest_dir = Path(workspace.storage_path) / subdir
    await asyncio.to_thread(dest_dir.mkdir, parents=True, exist_ok=True)

    dest_path = dest_dir / stored_name
    size = 0
    async with aiofiles.open(dest_path, "wb") as fh:
        while True:
            chunk = await upload.read(_CHUNK)
            if not chunk:
                break
            await fh.write(chunk)
            size += len(chunk)

    relative_path = f"{subdir}/{stored_name}"

    file = await file_crud.create(
        db,
        workspace_id=workspace.id,
        original_name=safe_original,
        stored_name=stored_name,
        mime_type=mime,
        size_bytes=size,
        relative_path=relative_path,
    )

    await job_crud.enqueue(
        db,
        kind="extract_text",
        payload={"file_id": str(file.id)},
        workspace_id=workspace.id,
    )

    await activity_crud.log(
        db,
        workspace_id=workspace.id,
        entity_kind=EntityKind.FILE,
        entity_id=file.id,
        action="file.uploaded",
    )

    await db.commit()
    await db.refresh(file)
    return file


async def delete_file(db: AsyncSession, id: UUID, workspace: Workspace) -> bool:
    deleted = await file_crud.soft_delete(db, id, workspace.id)
    if not deleted:
        return False

    # Fetch the row again to log — soft_delete returns bool, re-fetch for entity_id logging
    # We already know id here, so log directly
    await activity_crud.log(
        db,
        workspace_id=workspace.id,
        entity_kind=EntityKind.FILE,
        entity_id=id,
        action="file.deleted",
    )

    await db.commit()
    return True


def resolve_disk_path(workspace: Workspace, file: File) -> Path:
    workspace_root = Path(workspace.storage_path).resolve()
    candidate = (workspace_root / file.relative_path).resolve()

    if not candidate.is_relative_to(workspace_root):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found")
    if not candidate.exists():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found on disk")

    return candidate
