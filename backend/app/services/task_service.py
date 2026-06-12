from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.enums import EntityKind, TaskStatus
from app.crud import activity_crud, task_crud
from app.models.task import Task, task_dependencies
from app.schemas.task import TaskCreate, TaskResponse, TaskUpdate


def to_response(task: Task) -> TaskResponse:
    """Build TaskResponse from a Task ORM instance, computing derived fields."""
    is_blocked = any(
        dep.status != TaskStatus.DONE and not dep.is_deleted for dep in task.depends_on
    )
    depends_on_ids = [dep.id for dep in task.depends_on if not dep.is_deleted]
    return TaskResponse(
        id=task.id,
        title=task.title,
        description=task.description,
        status=TaskStatus(task.status),
        priority=task.priority,  # type: ignore[arg-type]
        deadline=task.deadline,
        project_id=task.project_id,
        is_blocked=is_blocked,
        depends_on_ids=depends_on_ids,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


async def create_task(db: AsyncSession, payload: TaskCreate, workspace_id: UUID) -> TaskResponse:
    task = await task_crud.create(db, payload, workspace_id)
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.TASK,
        entity_id=task.id,
        action="task.created",
    )
    await db.commit()
    await db.refresh(task)
    return to_response(task)


async def update_task(
    db: AsyncSession, id: UUID, workspace_id: UUID, payload: TaskUpdate
) -> TaskResponse | None:
    task = await task_crud.update_partial(db, id, workspace_id, payload)
    if not task:
        return None
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.TASK,
        entity_id=task.id,
        action="task.updated",
    )
    await db.commit()
    await db.refresh(task)
    return to_response(task)


async def delete_task(db: AsyncSession, id: UUID, workspace_id: UUID) -> bool:
    deleted = await task_crud.soft_delete(db, id, workspace_id)
    if not deleted:
        return False
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.TASK,
        entity_id=id,
        action="task.deleted",
    )
    await db.commit()
    return True


async def change_status(
    db: AsyncSession, id: UUID, workspace_id: UUID, new_status: TaskStatus
) -> TaskResponse | None:
    task = await task_crud.get_one(db, id, workspace_id)
    if not task:
        return None

    _blocking_statuses = {TaskStatus.DOING, TaskStatus.REVIEW, TaskStatus.DONE}
    if new_status in _blocking_statuses:
        incomplete_deps = [
            dep for dep in task.depends_on if dep.status != TaskStatus.DONE and not dep.is_deleted
        ]
        if incomplete_deps:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Task is blocked by incomplete dependencies",
            )

    old_status = task.status
    task.status = new_status
    await db.flush()
    await db.refresh(task)
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.TASK,
        entity_id=task.id,
        action="task.status_changed",
        detail={"from": old_status, "to": new_status},
    )
    await db.commit()
    await db.refresh(task)
    return to_response(task)


async def _creates_cycle(db: AsyncSession, task_id: UUID, dep_id: UUID) -> bool:
    """BFS over the dependency edge table: cycle iff task_id is reachable from dep_id."""
    frontier: set[UUID] = {dep_id}
    seen: set[UUID] = set()
    while frontier:
        result = await db.execute(
            select(task_dependencies.c.depends_on_id).where(
                task_dependencies.c.task_id.in_(frontier)
            )
        )
        next_ids = {row[0] for row in result} - seen
        if task_id in next_ids:
            return True
        seen |= next_ids
        frontier = next_ids
    return False


async def add_dependency(
    db: AsyncSession, id: UUID, dep_id: UUID, workspace_id: UUID
) -> TaskResponse | None:
    if id == dep_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A task cannot depend on itself",
        )

    task = await task_crud.get_one(db, id, workspace_id)
    if not task:
        return None

    dep_task = await task_crud.get_one(db, dep_id, workspace_id)
    if not dep_task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dependency task not found",
        )

    # Cycle detection: if `id` is reachable from dep_id, adding this edge creates a cycle
    if await _creates_cycle(db, id, dep_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Dependency cycle detected",
        )

    # Avoid duplicate edges
    existing_ids = {dep.id for dep in task.depends_on}
    if dep_id not in existing_ids:
        task.depends_on.append(dep_task)
        await db.flush()

    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.TASK,
        entity_id=task.id,
        action="task.dependency_added",
        detail={"depends_on_id": str(dep_id)},
    )
    await db.commit()
    await db.refresh(task)
    return to_response(task)


async def remove_dependency(
    db: AsyncSession, id: UUID, dep_id: UUID, workspace_id: UUID
) -> TaskResponse | None:
    task = await task_crud.get_one(db, id, workspace_id)
    if not task:
        return None

    dep_task = next((dep for dep in task.depends_on if dep.id == dep_id), None)
    if dep_task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dependency not found on this task",
        )

    task.depends_on.remove(dep_task)
    await db.flush()
    await activity_crud.log(
        db,
        workspace_id=workspace_id,
        entity_kind=EntityKind.TASK,
        entity_id=task.id,
        action="task.dependency_removed",
        detail={"depends_on_id": str(dep_id)},
    )
    await db.commit()
    await db.refresh(task)
    return to_response(task)
