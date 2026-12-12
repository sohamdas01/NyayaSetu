"""Configuration, read from environment variables and the .env file in the repo root.

Real environment variables win over .env. An empty value counts as "not set".
"""

import os
from pathlib import Path

from dotenv import load_dotenv

AI_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = AI_DIR.parent

load_dotenv(REPO_ROOT / ".env")


def _env(name: str, default: str = "") -> str:
    return os.environ.get(name, "").strip() or default


def _data_dir() -> Path:
    """DATA_DIR; a relative value such as ../data is relative to ai/, not the working directory."""
    return (AI_DIR / _env("DATA_DIR", "../data")).resolve()


QDRANT_URL = _env("QDRANT_URL")
QDRANT_API_KEY = _env("QDRANT_API_KEY")
HF_TOKEN = _env("HF_TOKEN")
LLM_PROVIDER = _env("LLM_PROVIDER")
LLM_API_KEY = _env("LLM_API_KEY")
LLM_MODEL = _env("LLM_MODEL")
EMBED_MODEL = _env("EMBED_MODEL", "sohamdas01/bge-m3-ilpcsr")
LSI_MODEL = _env("LSI_MODEL", "sohamdas01/inlegalbert-lsi-ipc")
DATA_DIR = _data_dir()


def is_fake() -> bool:
    """True when NYAYA_FAKE is "1" (the default). Read on every call so tests can switch it."""
    return _env("NYAYA_FAKE", "1") == "1"
