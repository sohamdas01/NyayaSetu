"""Fake mode: serves the contract's mock responses until the real pipeline exists."""

import json
from typing import Any

from .config import REPO_ROOT

MOCKS_DIR = REPO_ROOT / "contracts" / "mocks"

# The backend adds these two keys itself.
_BACKEND_KEYS = ("query_id", "latency_ms")


def load_answer(route: str) -> dict[str, Any]:
    """Return the /api/query mock for "research" or "lookup", without the backend's keys.

    The file is read on each call, so callers can change the result safely.
    """
    mock = json.loads((MOCKS_DIR / f"query_{route}.json").read_text(encoding="utf-8"))
    return {key: value for key, value in mock.items() if key not in _BACKEND_KEYS}
