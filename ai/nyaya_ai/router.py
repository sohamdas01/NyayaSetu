"""Decides whether a query is a quick section lookup or a full research question."""

import re
from typing import Literal

from .ids import find_section_ids

MAX_LOOKUP_WORDS = 12

_CASE_LAW_WORDS = re.compile(
    r"\b(?:judgments?|judgement|cases?|citing|cited|precedents?|court)\b", re.IGNORECASE
)


def route(query: str) -> Literal["lookup", "research"]:
    """Return "lookup" for short questions about one or two sections, else "research"."""
    if len(query.split()) > MAX_LOOKUP_WORDS or _CASE_LAW_WORDS.search(query):
        return "research"
    return "lookup" if 1 <= len(find_section_ids(query)) <= 2 else "research"
