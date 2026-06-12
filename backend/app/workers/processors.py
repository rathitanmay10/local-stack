"""Background job processors.

Registered with @processor("kind"). The runner commits after the processor
returns — processors must flush, not commit.
"""

import asyncio
import logging
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.file import File
from app.models.job import Job
from app.models.workspace import Workspace
from app.workers.runner import processor

logger = logging.getLogger(__name__)

_TEXT_MIME_PREFIXES = ("text/",)
_TEXT_MIME_EXACT = {"application/json"}
_MAX_TEXT = 500_000


@processor("extract_text")
async def extract_text(session: AsyncSession, job: Job) -> None:
    file_id_str: str = job.payload.get("file_id", "")
    try:
        file_id = UUID(file_id_str)
    except ValueError:
        logger.warning("extract_text: invalid file_id %r in job %s", file_id_str, job.id)
        return

    file_result = await session.execute(
        select(File).where(
            File.id == file_id,
            File.workspace_id == job.workspace_id,
            File.is_deleted.is_(False),
        )
    )
    file = file_result.scalar_one_or_none()
    if file is None:
        logger.info("extract_text: file %s not found, skipping job %s", file_id, job.id)
        return

    ws_result = await session.execute(select(Workspace).where(Workspace.id == file.workspace_id))
    workspace = ws_result.scalar_one_or_none()
    if workspace is None:
        logger.warning(
            "extract_text: workspace %s not found for file %s", file.workspace_id, file_id
        )
        return

    from pathlib import Path

    disk_path = (Path(workspace.storage_path) / file.relative_path).resolve()
    workspace_root = Path(workspace.storage_path).resolve()

    if not disk_path.is_relative_to(workspace_root) or not disk_path.exists():
        logger.warning("extract_text: disk path %s missing or escapes workspace", disk_path)
        return

    mime = file.mime_type
    is_text = mime.startswith(_TEXT_MIME_PREFIXES) or mime in _TEXT_MIME_EXACT

    if not is_text:
        # PDF / OCR to be added later
        return

    def _read_text() -> str:
        return disk_path.read_text(encoding="utf-8", errors="replace")

    raw = await asyncio.to_thread(_read_text)
    file.extracted_text = raw[:_MAX_TEXT]
    await session.flush()
