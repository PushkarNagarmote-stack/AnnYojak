from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BACKEND_DIR.parent

# Load root .env first, then allow backend/.env to override for local workflows.
load_dotenv(REPO_ROOT / ".env", override=False)
load_dotenv(BACKEND_DIR / ".env", override=True)


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_csv(value: str | None, default: list[str]) -> list[str]:
    if not value:
        return default
    return [item.strip() for item in value.split(",") if item.strip()]


class Config:
    APP_NAME = "AnnYojak API"
    FLASK_ENV = os.getenv("FLASK_ENV", "development")
    DEBUG = _parse_bool(os.getenv("FLASK_DEBUG"), default=(FLASK_ENV == "development"))
    TESTING = False

    HOST = os.getenv("BACKEND_HOST", "127.0.0.1")
    PORT = int(os.getenv("BACKEND_PORT", "5000"))

    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "")
    JWT_EXPIRES_HOURS = int(os.getenv("JWT_EXPIRES_HOURS", "24"))

    CORS_ORIGINS = _parse_csv(
        os.getenv("CORS_ORIGINS"),
        ["http://localhost:5173", "http://127.0.0.1:5173"],
    )

    MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/annyojak")
    MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "annyojak")
    MONGO_CONNECT_TIMEOUT_MS = int(os.getenv("MONGO_CONNECT_TIMEOUT_MS", "2000"))

    DEMO_MODE = _parse_bool(os.getenv("DEMO_MODE"), default=False)
    DEMO_AUTO_SEED = _parse_bool(os.getenv("DEMO_AUTO_SEED"), default=True)
    DEMO_SEED_24H = _parse_bool(os.getenv("DEMO_SEED_24H"), default=False)

    MATCH_WEIGHT_DISTANCE = float(os.getenv("MATCH_WEIGHT_DISTANCE", "0.35"))
    MATCH_WEIGHT_CAPACITY = float(os.getenv("MATCH_WEIGHT_CAPACITY", "0.30"))
    MATCH_WEIGHT_TIME = float(os.getenv("MATCH_WEIGHT_TIME", "0.25"))
    MATCH_WEIGHT_AVAILABILITY = float(os.getenv("MATCH_WEIGHT_AVAILABILITY", "0.10"))
    EST_AVG_SPEED_KMH = float(os.getenv("EST_AVG_SPEED_KMH", "20"))
    EST_HANDLING_BUFFER_MINUTES = float(os.getenv("EST_HANDLING_BUFFER_MINUTES", "20"))

    # Optional AI integration (Phase 8). Never log or expose these keys.
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
    GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
    GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
    GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b").strip() or "openai/gpt-oss-20b"
    AI_TIMEOUT_SECONDS = float(os.getenv("AI_TIMEOUT_SECONDS", "12"))
