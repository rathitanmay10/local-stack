from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.db import get_db
from app.dependencies.workspace import get_active_workspace
from app.models.workspace import Workspace

DbDep = Annotated[AsyncSession, Depends(get_db)]
WorkspaceDep = Annotated[Workspace, Depends(get_active_workspace)]
SettingsDep = Annotated[Settings, Depends(get_settings)]
