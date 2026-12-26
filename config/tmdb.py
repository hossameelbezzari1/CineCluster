import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

TMDB_CONFIG = {
    "api_key": os.getenv("TMDB_API_KEY", "").strip(),
    "base_url": os.getenv("TMDB_BASE_URL", "https://api.themoviedb.org/3").rstrip("/"),
    "image_base_url": os.getenv("TMDB_IMAGE_BASE_URL", "https://image.tmdb.org/t/p").rstrip("/"),
    "language": os.getenv("TMDB_LANGUAGE", "en-US"),
    "timeout": float(os.getenv("TMDB_TIMEOUT", "10.0")),
}


def is_tmdb_configured() -> bool:
    return bool(TMDB_CONFIG["api_key"])


def build_image_url(path: str | None, size: str = "w500") -> str | None:
    if not path:
        return None
    if path.startswith("http://") or path.startswith("https://"):
        return path
    clean = path if path.startswith("/") else f"/{path}"
    return f"{TMDB_CONFIG['image_base_url']}/{size}{clean}"
