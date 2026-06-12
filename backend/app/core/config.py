from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    database_url: str = "postgresql+asyncpg://localhost:5432/localstack"
    storage_root: Path = Path.home() / "LocalStack"
    cors_origins: list[str] = ["http://localhost:5173"]
    job_poll_interval_seconds: float = 2.0

    @field_validator("storage_root")
    @classmethod
    def expand_storage_root(cls, v: Path) -> Path:
        return v.expanduser().resolve()


@lru_cache
def get_settings() -> Settings:
    return Settings()
