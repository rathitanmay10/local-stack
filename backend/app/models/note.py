from sqlalchemy import String, Text
from sqlalchemy.dialects.postgresql import TSVECTOR
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, SoftDeleteMixin, TimestampMixin, WorkspaceScopedMixin


class Note(Base, TimestampMixin, SoftDeleteMixin, WorkspaceScopedMixin):
    __tablename__ = "notes"

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    body: Mapped[str] = mapped_column(Text, default="", nullable=False)
    search_vector: Mapped[str | None] = mapped_column(TSVECTOR, nullable=True)
