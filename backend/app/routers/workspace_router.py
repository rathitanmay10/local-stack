from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Path, status

from app.crud import workspace_crud
from app.dependencies.types import DbDep, SettingsDep
from app.schemas.workspace import WorkspaceCreate, WorkspaceResponse, WorkspaceUpdate
from app.services import workspace_service

router = APIRouter(prefix="/workspaces", tags=["workspaces"])

WorkspaceIdPath = Annotated[UUID, Path()]


@router.get("/")
async def list_workspaces(db: DbDep) -> list[WorkspaceResponse]:
    return await workspace_crud.get_many(db)


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_workspace(
    payload: WorkspaceCreate, db: DbDep, settings: SettingsDep
) -> WorkspaceResponse:
    return await workspace_service.create_workspace(db, payload, settings)


@router.get("/{workspace_id}")
async def get_workspace(workspace_id: WorkspaceIdPath, db: DbDep) -> WorkspaceResponse:
    workspace = await workspace_crud.get_one(db, workspace_id)
    if not workspace:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Workspace not found")
    return workspace


@router.patch("/{workspace_id}")
async def update_workspace(
    workspace_id: WorkspaceIdPath, payload: WorkspaceUpdate, db: DbDep
) -> WorkspaceResponse:
    return await workspace_service.update_workspace(db, workspace_id, payload)


@router.delete("/{workspace_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_workspace(workspace_id: WorkspaceIdPath, db: DbDep) -> None:
    await workspace_service.delete_workspace(db, workspace_id)
