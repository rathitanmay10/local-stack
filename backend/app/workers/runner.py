"""Generic background job loop.

Claims pending jobs with SELECT ... FOR UPDATE SKIP LOCKED and dispatches to
registered processors. Processors are registered via @processor("kind") and
receive (session, job). Blocking processors must wrap heavy work in
asyncio.to_thread themselves.
"""

import asyncio
import logging
from collections.abc import Awaitable, Callable
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.db import async_session_factory
from app.core.enums import JobStatus
from app.models.job import Job

logger = logging.getLogger(__name__)

Processor = Callable[[AsyncSession, Job], Awaitable[None]]

_registry: dict[str, Processor] = {}


def processor(kind: str) -> Callable[[Processor], Processor]:
    def decorator(fn: Processor) -> Processor:
        _registry[kind] = fn
        return fn

    return decorator


async def _claim_and_run_one() -> bool:
    """Claim one pending job and run it. Returns True if a job was processed."""
    async with async_session_factory() as session:
        result = await session.execute(
            select(Job)
            .where(Job.status == JobStatus.PENDING)
            .order_by(Job.created_at)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        job = result.scalar_one_or_none()
        if job is None:
            return False

        job.status = JobStatus.RUNNING
        job.started_at = datetime.now(tz=UTC)
        await session.commit()

        fn = _registry.get(job.kind)
        try:
            if fn is None:
                raise RuntimeError(f"No processor registered for job kind {job.kind!r}")
            await fn(session, job)
            job.status = JobStatus.DONE
        except Exception as exc:
            logger.exception("Job %s (%s) failed", job.id, job.kind)
            await session.rollback()
            job.status = JobStatus.FAILED
            job.error = str(exc)[:2000]
        job.finished_at = datetime.now(tz=UTC)
        await session.commit()
        return True


async def job_loop(stop_event: asyncio.Event) -> None:
    interval = get_settings().job_poll_interval_seconds
    while not stop_event.is_set():
        try:
            worked = await _claim_and_run_one()
        except Exception:
            logger.exception("Job loop iteration failed")
            worked = False
        if not worked:
            try:
                await asyncio.wait_for(stop_event.wait(), timeout=interval)
            except TimeoutError:
                pass
