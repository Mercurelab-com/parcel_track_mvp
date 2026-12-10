import json
import os
from typing import Optional
from dotenv import load_dotenv

# Load environment variables from .env file if present
load_dotenv()

DEFAULT_ALLOWED_ORIGINS: list[str] = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


def parse_allowed_origins(raw_origins: Optional[str]) -> list[str]:
    """Parse ALLOWED_ORIGINS from a comma-separated string or JSON list.

    Always keeps http://localhost:5173 for local Vite development and merges
    any configured origins (such as the live Vercel domain) without trailing
    slashes or duplicates.
    """
    origins: list[str] = list(DEFAULT_ALLOWED_ORIGINS)
    if not raw_origins or not raw_origins.strip():
        return origins

    raw = raw_origins.strip()
    parsed: list[str] = []
    if raw.startswith("["):
        try:
            loaded = json.loads(raw)
            if isinstance(loaded, list):
                parsed = [str(item) for item in loaded]
            else:
                parsed = raw.split(",")
        except json.JSONDecodeError:
            parsed = raw.split(",")
    else:
        parsed = raw.split(",")

    for origin in parsed:
        cleaned = origin.strip().rstrip("/")
        if cleaned and cleaned not in origins:
            origins.append(cleaned)

    return origins


class Settings:
    PROJECT_NAME: str = os.getenv("PROJECT_NAME", "ParcelTrack API")
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    API_PREFIX: str = os.getenv("API_PREFIX", "/api")

    # Database URL (supports PostgreSQL in production or SQLite locally)
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./parceltrack.db")

    # CORS origins: local Vite dev + live Vercel domain(s) via ALLOWED_ORIGINS env var
    ALLOWED_ORIGINS: list[str] = parse_allowed_origins(os.getenv("ALLOWED_ORIGINS"))

    # Optional Telegram lead notification settings
    TELEGRAM_BOT_TOKEN: Optional[str] = os.getenv("TELEGRAM_BOT_TOKEN") or None
    TELEGRAM_CHAT_ID: Optional[str] = os.getenv("TELEGRAM_CHAT_ID") or None


settings = Settings()
