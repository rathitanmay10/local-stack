from fastapi import APIRouter

from app.dependencies.types import DbDep, WorkspaceDep
from app.schemas.dashboard import DashboardResponse
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/")
async def get_dashboard(db: DbDep, workspace: WorkspaceDep) -> DashboardResponse:
    return await dashboard_service.get_dashboard(db, workspace.id)
