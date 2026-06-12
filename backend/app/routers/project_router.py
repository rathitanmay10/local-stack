import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, Query, status

from app.crud import project_crud
from app.dependencies.types import DbDep, WorkspaceDep
from app.schemas.project import ActivityEntry, ProjectCreate, ProjectResponse, ProjectUpdate
from app.services import project_service

router = APIRouter(prefix="/projects", tags=["projects"])

ProjectIdPath = Annotated[uuid.UUID, Path()]
SkipQuery = Annotated[int, Query(ge=0)]
LimitQuery = Annotated[int, Query(ge=1, le=100)]


@router.get("/")
async def list_projects(
    db: DbDep,
    workspace: WorkspaceDep,
    skip: SkipQuery = 0,
    limit: LimitQuery = 50,
) -> list[ProjectResponse]:
    return await project_crud.get_many(db, workspace.id, skip=skip, limit=limit)


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    db: DbDep,
    workspace: WorkspaceDep,
) -> ProjectResponse:
    return await project_service.create(db, payload, workspace.id)


@router.get("/{project_id}")
async def get_project(
    project_id: ProjectIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> ProjectResponse:
    project = await project_crud.get_one(db, project_id, workspace.id)
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    return project


@router.patch("/{project_id}")
async def update_project(
    project_id: ProjectIdPath,
    payload: ProjectUpdate,
    db: DbDep,
    workspace: WorkspaceDep,
) -> ProjectResponse:
    project = await project_service.update(db, project_id, workspace.id, payload)
    if not project:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: ProjectIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> None:
    deleted = await project_service.delete(db, project_id, workspace.id)
    if not deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")


@router.get("/{project_id}/timeline")
async def get_project_timeline(
    project_id: ProjectIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
    limit: LimitQuery = 50,
) -> list[ActivityEntry]:
    timeline = await project_service.get_timeline(db, project_id, workspace.id, limit=limit)
    if timeline is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    return timeline
