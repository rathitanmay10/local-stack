import uuid
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.core.enums import EntityKind


class Goal(BaseModel):
    title: Annotated[str, Field(min_length=1)]
    done: bool = False


class ProjectCreate(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=200)]
    description: str = ""
    goals: list[Goal] = []


class ProjectUpdate(BaseModel):
    name: Annotated[str | None, Field(min_length=1, max_length=200)] = None
    description: str | None = None
    goals: list[Goal] | None = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str
    goals: list[Goal]
    created_at: datetime
    updated_at: datetime


class ActivityEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    entity_kind: EntityKind
    entity_id: uuid.UUID
    action: str
    detail: dict
    created_at: datetime
