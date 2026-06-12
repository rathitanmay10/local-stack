import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.enums import EntityKind
from app.crud import activity_crud, project_crud
from app.models.activity import Activity
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate


async def create(
    db: AsyncSession,
    payload: ProjectCreate,
    workspace_id: uuid.UUID,
) -> Project:
    project = await project_crud.create(db, payload, workspace_id)
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.PROJECT,
        entity_id=project.id,
        action="project.created",
    )
    await db.commit()
    await db.refresh(project)
    return project


async def update(
    db: AsyncSession,
    id: uuid.UUID,
    workspace_id: uuid.UUID,
    payload: ProjectUpdate,
) -> Project | None:
    project = await project_crud.update_partial(db, id, workspace_id, payload)
    if not project:
        return None
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.PROJECT,
        entity_id=project.id,
        action="project.updated",
    )
    await db.commit()
    await db.refresh(project)
    return project


async def delete(
    db: AsyncSession,
    id: uuid.UUID,
    workspace_id: uuid.UUID,
) -> bool:
    deleted = await project_crud.soft_delete(db, id, workspace_id)
    if not deleted:
        return False
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.PROJECT,
        entity_id=id,
        action="project.deleted",
    )
    await db.commit()
    return True


async def get_timeline(
    db: AsyncSession,
    id: uuid.UUID,
    workspace_id: uuid.UUID,
    limit: int = 50,
) -> list[Activity] | None:
    project = await project_crud.get_one(db, id, workspace_id)
    if not project:
        return None
    result = await db.execute(
        select(Activity)
        .where(
            Activity.workspace_id == workspace_id,
            Activity.entity_kind == EntityKind.PROJECT,
            Activity.entity_id == id,
        )
        .order_by(Activity.created_at.desc())
        .limit(limit)
    )
    return list(result.scalars().all())
