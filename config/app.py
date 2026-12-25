from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class AppConfig(BaseSettings):
    APP_NAME: str = "MovieCluster"
    APP_ENV: str = "development"
    APP_DEBUG: bool = True
    APP_HOST: str = "127.0.0.1"
    APP_PORT: int = 8000
    APP_URL: str = "http://127.0.0.1:8000"

    STORAGE_DIR: Path = BASE_DIR / "storage"
    DATASETS_DIR: Path = BASE_DIR / "storage" / "app" / "datasets"
    PROCESSED_DIR: Path = BASE_DIR / "storage" / "app" / "processed"
    MODELS_DIR: Path = BASE_DIR / "storage" / "app" / "models"
    EXPORTS_DIR: Path = BASE_DIR / "storage" / "app" / "exports"

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


app_config = AppConfig()
