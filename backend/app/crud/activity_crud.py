from typing import Any
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.enums import EntityKind
from app.models.activity import Activity


async def log(
    db: AsyncSession,
    workspace_id: UUID,
    entity_kind: EntityKind,
    entity_id: UUID,
    action: str,
    detail: dict[str, Any] | None = None,
) -> Activity:
    entry = Activity(
        workspace_id=workspace_id,
        entity_kind=entity_kind,
        entity_id=entity_id,
        action=action,
        detail=detail or {},
    )
    db.add(entry)
    await db.flush()
    return entry


async def list_recent(
    db: AsyncSession, workspace_id: UUID, limit: int = 20
) -> list[Activity]:
    result = await db.execute(
        select(Activity)
        .where(Activity.workspace_id == workspace_id)
        .order_by(Activity.created_at.desc())
        .limit(limit)
    )
    return list(result.scalars().all())
