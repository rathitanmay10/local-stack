import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.workers.processors  # noqa: F401 — registers job processors
from app.core.config import get_settings
from app.routers.dashboard_router import router as dashboard_router
from app.routers.file_router import router as file_router
from app.routers.job_router import router as job_router
from app.routers.note_router import router as note_router
from app.routers.project_router import router as project_router
from app.routers.search_router import router as search_router
from app.routers.task_router import router as task_router
from app.routers.workspace_router import router as workspace_router
from app.workers.runner import job_loop


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    stop_event = asyncio.Event()
    worker_task = asyncio.create_task(job_loop(stop_event))
    yield
    stop_event.set()
    await worker_task


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="LocalStack", lifespan=lifespan)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    for router in (
        workspace_router,
        note_router,
        file_router,
        job_router,
        task_router,
        project_router,
        search_router,
        dashboard_router,
    ):
        app.include_router(router, prefix="/api")

    return app


app = create_app()
