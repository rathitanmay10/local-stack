from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, status
from fastapi import Path as FPath

from app.core.enums import JobStatus
from app.crud import job_crud
from app.dependencies.types import DbDep, WorkspaceDep
from app.schemas.job import JobRead

router = APIRouter(prefix="/jobs", tags=["jobs"])

JobIdPath = Annotated[UUID, FPath()]
StatusFilter = Annotated[JobStatus | None, Query()]


@router.get("/")
async def list_jobs(
    db: DbDep,
    workspace: WorkspaceDep,
    status_filter: StatusFilter = None,
) -> list[JobRead]:
    return await job_crud.get_many(db, workspace.id, status=status_filter)


@router.get("/{job_id}")
async def get_job(
    job_id: JobIdPath,
    db: DbDep,
    workspace: WorkspaceDep,
) -> JobRead:
    row = await job_crud.get_one(db, job_id, workspace.id)
    if not row:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")
    return row
