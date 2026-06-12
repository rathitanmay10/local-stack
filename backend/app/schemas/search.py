from pydantic import BaseModel

from app.schemas.file import FileRead
from app.schemas.note import NoteResponse
from app.schemas.project import ProjectResponse
from app.schemas.task import TaskResponse


class SearchResults(BaseModel):
    notes: list[NoteResponse]
    files: list[FileRead]
    tasks: list[TaskResponse]
    projects: list[ProjectResponse]
