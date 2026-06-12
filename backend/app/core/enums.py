from enum import Enum


class TaskStatus(str, Enum):
    INBOX = "inbox"
    PLANNED = "planned"
    DOING = "doing"
    REVIEW = "review"
    DONE = "done"


class TaskPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class JobStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    DONE = "done"
    FAILED = "failed"


class EntityKind(str, Enum):
    NOTE = "note"
    FILE = "file"
    TASK = "task"
    PROJECT = "project"
    WORKSPACE = "workspace"
