"""Fake mode must return exactly the shapes in contracts/mocks/."""

import inspect
import json
import logging
from pathlib import Path

import pytest

import nyaya_ai

MOCKS = Path(__file__).resolve().parents[2] / "contracts" / "mocks"
RESEARCH_QUERY = "Accused stabbed the victim after a land dispute"


def mock(name):
    return json.loads((MOCKS / name).read_text(encoding="utf-8"))


@pytest.fixture(autouse=True)
def fake_mode(monkeypatch):
    monkeypatch.setenv("NYAYA_FAKE", "1")


@pytest.mark.parametrize(
    ("query", "mock_file"),
    [(RESEARCH_QUERY, "query_research.json"), ("What is IPC 420?", "query_lookup.json")],
)
def test_answer_query_is_the_mock_without_backend_keys(query, mock_file):
    expected = mock(mock_file)
    result = nyaya_ai.answer_query(query)
    assert set(result) == set(expected) - {"query_id", "latency_ms"}
    assert result == {key: expected[key] for key in result}


def test_predict_sections():
    expected = mock("query_research.json")["possible_sections"]
    result = nyaya_ai.predict_sections(RESEARCH_QUERY)
    assert result
    assert all(set(item) == set(expected[0]) for item in result)
    assert nyaya_ai.predict_sections(RESEARCH_QUERY, top_n=2) == expected[:2]


def test_search_cases():
    expected = mock("query_research.json")["similar_cases"]
    result = nyaya_ai.search_cases(RESEARCH_QUERY)
    assert result
    assert all(set(item) == set(expected[0]) for item in result)
    assert nyaya_ai.search_cases(RESEARCH_QUERY, k=2) == expected[:2]


def test_signatures():
    def params(function):
        return [(p.name, p.default) for p in inspect.signature(function).parameters.values()]

    required = inspect.Parameter.empty
    assert params(nyaya_ai.load_models) == []
    assert params(nyaya_ai.answer_query) == [("query", required), ("top_k_cases", 5)]
    assert params(nyaya_ai.predict_sections) == [("text", required), ("top_n", 5)]
    assert params(nyaya_ai.search_cases) == [("text", required), ("k", 5)]


def test_load_models_logs_fake_mode(caplog):
    with caplog.at_level(logging.INFO, logger="nyaya_ai"):
        assert nyaya_ai.load_models() is None
    assert "fake mode" in caplog.text


def test_fake_mode_is_the_default(monkeypatch):
    monkeypatch.delenv("NYAYA_FAKE")
    assert nyaya_ai.answer_query(RESEARCH_QUERY)["route"] == "research"


@pytest.mark.parametrize(
    "call",
    [
        nyaya_ai.load_models,
        lambda: nyaya_ai.answer_query(RESEARCH_QUERY),
        lambda: nyaya_ai.predict_sections(RESEARCH_QUERY),
        lambda: nyaya_ai.search_cases(RESEARCH_QUERY),
    ],
)
def test_real_mode_is_not_implemented(monkeypatch, call):
    monkeypatch.setenv("NYAYA_FAKE", "0")
    with pytest.raises(NotImplementedError, match="real pipeline arrives in A5-A10"):
        call()
