from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Path, Query, status
from pydantic import BaseModel

from app.core.enums import TaskStatus
from app.crud import task_crud
from app.dependencies.types import DbDep, WorkspaceDep
from app.schemas.task import TaskCreate, TaskResponse, TaskUpdate
from app.services import task_service

router = APIRouter(prefix="/tasks", tags=["tasks"])

TaskIdPath = Annotated[UUID, Path()]
DependsOnIdPath = Annotated[UUID, Path()]
SkipQuery = Annotated[int, Query(ge=0)]
LimitQuery = Annotated[int, Query(ge=1, le=100)]
StatusQuery = Annotated[TaskStatus | None, Query()]
ProjectIdQuery = Annotated[UUID | None, Query()]
DueBeforeQuery = Annotated[datetime | None, Query()]


class StatusUpdate(BaseModel):
    status: TaskStatus


@router.get("/")
async def list_tasks(
    db: DbDep,
    workspace: WorkspaceDep,
    status: StatusQuery = None,
    project_id: ProjectIdQuery = None,
    due_before: DueBeforeQuery = None,
    skip: SkipQuery = 0,
    limit: LimitQuery = 50,
) -> list[TaskResponse]:
    tasks = await task_crud.get_many(
        db,
        workspace.id,
        status=status,
        project_id=project_id,
        due_before=due_before,
        skip=skip,
        limit=limit,
    )
    return [task_service.to_response(t) for t in tasks]


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    db: DbDep,
    workspace: WorkspaceDep,
) -> TaskResponse:
    return await task_service.create_task(db, payload, workspace.id)


@router.get("/{task_id}")
async def get_task(
    task_id: TaskIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> TaskResponse:
    task = await task_crud.get_one(db, task_id, workspace.id)
    if not task:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return task_service.to_response(task)


@router.patch("/{task_id}")
async def update_task(
    task_id: TaskIdPath,
    payload: TaskUpdate,
    db: DbDep,
    workspace: WorkspaceDep,
) -> TaskResponse:
    result = await task_service.update_task(db, task_id, workspace.id, payload)
    if not result:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return result


@router.patch("/{task_id}/status")
async def change_task_status(
    task_id: TaskIdPath,
    payload: StatusUpdate,
    db: DbDep,
    workspace: WorkspaceDep,
) -> TaskResponse:
    result = await task_service.change_status(db, task_id, workspace.id, payload.status)
    if not result:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return result


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: TaskIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> None:
    deleted = await task_service.delete_task(db, task_id, workspace.id)
    if not deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")


@router.post("/{task_id}/dependencies/{depends_on_id}")
async def add_dependency(
    task_id: TaskIdPath,
    depends_on_id: DependsOnIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> TaskResponse:
    result = await task_service.add_dependency(db, task_id, depends_on_id, workspace.id)
    if not result:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return result


@router.delete("/{task_id}/dependencies/{depends_on_id}")
async def remove_dependency(
    task_id: TaskIdPath,
    depends_on_id: DependsOnIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> TaskResponse:
    result = await task_service.remove_dependency(db, task_id, depends_on_id, workspace.id)
    if not result:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return result
