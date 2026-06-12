from typing import Annotated

from fastapi import APIRouter, Query

from app.dependencies.types import DbDep, WorkspaceDep
from app.schemas.search import SearchResults
from app.services import search_service

router = APIRouter(prefix="/search", tags=["search"])


@router.get("/")
async def search(
    q: Annotated[str, Query(min_length=1)],
    db: DbDep,
    workspace: WorkspaceDep,
) -> SearchResults:
    return await search_service.search(db, workspace.id, q)
