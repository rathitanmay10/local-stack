import re
from pathlib import Path
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.enums import EntityKind
from app.crud import activity_crud, workspace_crud
from app.models.workspace import Workspace
from app.schemas.workspace import WorkspaceCreate, WorkspaceUpdate


def _slugify(name: str) -> str:
    slug = name.lower().strip()
    slug = re.sub(r"[^\w\s-]", "", slug)
    slug = re.sub(r"[\s_-]+", "-", slug)
    return slug.strip("-")


def _create_workspace_dirs(storage_path: Path) -> None:
    for subdir in ("docs", "tasks", "media", "projects", "backups"):
        (storage_path / subdir).mkdir(parents=True, exist_ok=True)


async def create_workspace(
    db: AsyncSession, payload: WorkspaceCreate, settings: Settings
) -> Workspace:
    existing = await workspace_crud.get_by_name(db, payload.name)
    if existing:
        raise HTTPException(status.HTTP_409_CONFLICT, "Workspace name already exists")

    if payload.storage_path:
        resolved_path = Path(payload.storage_path)
    else:
        resolved_path = settings.storage_root / _slugify(payload.name)

    _create_workspace_dirs(resolved_path)

    workspace = await workspace_crud.create(db, payload, str(resolved_path))

    await activity_crud.log(
        db,
        workspace_id=workspace.id,
        entity_kind=EntityKind.WORKSPACE,
        entity_id=workspace.id,
        action="workspace.created",
    )

    await db.commit()
    await db.refresh(workspace)
    return workspace


async def update_workspace(
    db: AsyncSession, id: UUID, payload: WorkspaceUpdate
) -> Workspace:
    workspace = await workspace_crud.get_one(db, id)
    if not workspace:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Workspace not found")

    if payload.name is not None and payload.name != workspace.name:
        conflict = await workspace_crud.get_by_name(db, payload.name)
        if conflict:
            raise HTTPException(status.HTTP_409_CONFLICT, "Workspace name already exists")

    updated = await workspace_crud.update_partial(db, id, payload)

    await activity_crud.log(
        db,
        workspace_id=id,
        entity_kind=EntityKind.WORKSPACE,
        entity_id=id,
        action="workspace.updated",
    )

    await db.commit()
    await db.refresh(updated)
    return updated


async def delete_workspace(db: AsyncSession, id: UUID) -> None:
    workspace = await workspace_crud.get_one(db, id)
    if not workspace:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Workspace not found")

    await workspace_crud.soft_delete(db, id)

    await activity_crud.log(
        db,
        workspace_id=id,
        entity_kind=EntityKind.WORKSPACE,
        entity_id=id,
        action="workspace.deleted",
    )

    await db.commit()
