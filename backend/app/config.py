"""Configuration settings for the Continual Memory backend."""

from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_prefix="CM_",
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    llm_provider: str = "demo"  # demo | openai | gemini | anthropic
    llm_api_key: str = ""
    llm_model: str = ""

    host: str = "0.0.0.0"
    port: int = 8000
    db_path: str = str(BASE_DIR / "backend" / "data" / "continual_memory.db")
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Continual Memory Policy & Scoring Parameters
    decay_lambda: float = 0.035
    retention_threshold: float = 0.35
    duplicate_similarity_threshold: float = 0.82
    related_similarity_threshold: float = 0.34

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
