import uuid
from typing import Any

from sqlalchemy import String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.enums import EntityKind
from app.models.base import Base, TimestampMixin, WorkspaceScopedMixin


class Activity(Base, TimestampMixin, WorkspaceScopedMixin):
    """Append-only activity log. No soft-delete — it IS the history."""

    __tablename__ = "activities"

    entity_kind: Mapped[EntityKind] = mapped_column(String(20), nullable=False)
    entity_id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True), nullable=False, index=True
    )
    action: Mapped[str] = mapped_column(String(50), nullable=False)
    detail: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict, nullable=False)
