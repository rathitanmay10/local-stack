from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, SoftDeleteMixin, TimestampMixin


class Workspace(Base, TimestampMixin, SoftDeleteMixin):
    __tablename__ = "workspaces"

    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    storage_path: Mapped[str] = mapped_column(Text, nullable=False)
    appearance: Mapped[str] = mapped_column(String(20), default="system", nullable=False)
