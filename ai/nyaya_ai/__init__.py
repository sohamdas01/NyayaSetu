"""NyayaSetu AI module. The backend imports only these four functions and `nyaya_ai.ids`.

Return shapes are defined in contracts/api_contract.md.
"""

import logging
from typing import Any

from . import config, fake, router

__all__ = ["answer_query", "load_models", "predict_sections", "search_cases"]

logger = logging.getLogger(__name__)


def _require_fake_mode() -> None:
    if not config.is_fake():
        raise NotImplementedError("real pipeline arrives in A5-A10")


def load_models() -> None:
    """Load every model and data file once. Called in the FastAPI lifespan."""
    _require_fake_mode()
    logger.info("fake mode")


def answer_query(query: str, top_k_cases: int = 5) -> dict[str, Any]:
    """Return the /api/query response WITHOUT query_id and latency_ms.

    Raises TimeoutError if the LLM times out (backend maps to AI_TIMEOUT).
    Fake mode returns the whole mock and ignores top_k_cases.
    """
    _require_fake_mode()
    return fake.load_answer(router.route(query))


def predict_sections(text: str, top_n: int = 5) -> list[dict[str, Any]]:
    """Return the likely IPC sections. Items are shaped like possible_sections."""
    _require_fake_mode()
    return fake.load_answer("research")["possible_sections"][:top_n]


def search_cases(text: str, k: int = 5) -> list[dict[str, Any]]:
    """Return similar judgments. Items are shaped like similar_cases."""
    _require_fake_mode()
    return fake.load_answer("research")["similar_cases"][:k]
