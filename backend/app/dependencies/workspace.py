from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.models.workspace import Workspace


async def get_active_workspace(
    db: Annotated[AsyncSession, Depends(get_db)],
    x_workspace_id: Annotated[UUID | None, Header()] = None,
) -> Workspace:
    if x_workspace_id is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No workspace selected")
    result = await db.execute(
        select(Workspace).where(
            Workspace.id == x_workspace_id, Workspace.is_deleted.is_(False)
        )
    )
    workspace = result.scalar_one_or_none()
    if not workspace:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Workspace not found")
    return workspace
