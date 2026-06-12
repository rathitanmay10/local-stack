from pydantic import BaseModel

from app.schemas.project import ActivityEntry
from app.schemas.task import TaskResponse


class DashboardCounts(BaseModel):
    notes: int
    files: int
    tasks_open: int
    tasks_done: int
    projects: int


class DashboardResponse(BaseModel):
    overdue_tasks: list[TaskResponse]
    due_today: list[TaskResponse]
    recent_activity: list[ActivityEntry]
    counts: DashboardCounts
