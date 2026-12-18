"""Tests for scripts/clean_sections.py. They need no data files."""

import importlib.util
import json
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "clean_sections.py"
spec = importlib.util.spec_from_file_location("clean_sections", SCRIPT)
cs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cs)


# 1. Footnote markers
@pytest.mark.parametrize(
    ("raw", "clean"),
    [
        ("with 1 *[imprisonment for life], or", "with imprisonment for life, or"),
        ("with 1*[imprisonment for life], or", "with imprisonment for life, or"),
        ("equivalent to 4[imprisonment] for", "equivalent to imprisonment for"),
        ("in articles *[268 and 269], respectively", "in articles 268 and 269, respectively"),
        ("of 1 [Chhattisgarh, Jharkhand], Madhya", "of Chhattisgarh, Jharkhand, Madhya"),
        # nested footnotes lose both closing brackets
        (
            "shall 3*[extend to the whole of India 4*[except the State of Jammu and Kashmir]].",
            "shall extend to the whole of India except the State of Jammu and Kashmir.",
        ),
        # a real bracket inside a footnote is kept
        ("1 [FIRST SCHEDULE [Articles 1 and 4]]", "FIRST SCHEDULE [Articles 1 and 4]"),
        # omission markers
        ("guilty within 5*[India] 6****.", "guilty within India."),
        ("part of 6* [7**** 8*[India]].", "part of India."),
        # a marker left with two spaces after an inner one is removed
        ("resolution.] 1 2 [ [(9)]] The power", "resolution.] (9) The power"),
    ],
)
def test_remove_footnotes(raw, clean):
    assert cs.clean_text(raw) == clean


def test_footnote_rule_leaves_ordinary_text_alone():
    text = "under section 302 (5 of 1908 ) and clause (a) of sub-section (1)"
    assert cs.remove_footnotes(text) == text


def test_unclosed_footnote_drops_only_the_marker():
    assert cs.remove_footnotes("see 2*[section 3") == "see section 3"


# 2. Page-number hyphen breaks
@pytest.mark.parametrize(
    ("raw", "clean"),
    [
        ("taking cogniz- 1005 ance of such offence", "taking cognizance of such offence"),
        ("the Code of Civil Pro- 995 cedure, 1908", "the Code of Civil Procedure, 1908"),
    ],
)
def test_join_page_breaks(raw, clean):
    assert cs.clean_text(raw) == clean


# 3. "word- word" breaks
def test_close_hyphen_space_lowercase():
    assert cs.clean_text("Punishment for house-trespass or house- breaking") == (
        "Punishment for house-trespass or house-breaking"
    )
    assert cs.clean_text("House-   trespass in order") == "House-trespass in order"


def test_hyphen_space_before_capital_is_kept():
    assert cs.clean_text("a thing, who- First.") == "a thing, who- First."


# 4. Clause markers
@pytest.mark.parametrize(
    ("raw", "clean"),
    [
        ("or (b)of any means of transport", "or (b) of any means of transport"),
        ("(3)If such person is thereafter arrested", "(3) If such person is thereafter arrested"),
        ("(iv)such other condition", "(iv) such other condition"),
        ("(1A)The State Government", "(1A) The State Government"),
    ],
)
def test_space_clause_markers(raw, clean):
    assert cs.clean_text(raw) == clean


def test_clause_rule_leaves_words_and_spaced_markers_alone():
    for text in ("the person(s) named", "sub-section (1), it may", "clause (a) of", "(5 of 1908 )"):
        assert cs.space_clause_markers(text) == text


# 5. ". and" in titles
def test_title_dot_and():
    title = "Forged document or electronic record. and using it as genuine"
    expected = "Forged document or electronic record and using it as genuine"
    assert cs.clean_text(title, is_title=True) == expected


def test_dot_and_in_text_is_kept():
    text = "shall be liable to fine. and the court may"
    assert cs.clean_text(text) == text


# 6. Spaces
def test_collapse_spaces():
    assert cs.clean_text("  a male   human  being\n of any age ") == "a male human being of any age"


# Records
def test_clean_record_changes_only_title_and_text():
    record = {
        "id": "BNS-340",
        "act": "BNS",
        "status": "new",
        "section": "340",
        "title": "Forged document or electronic record. and using it as genuine",
        "chapter": "",
        "ipc_equivalent": ["471"],
        "text": "(1) A false document  is designated a forged document. (2)Whoever  uses it",
    }
    out = cs.clean_record(record)
    assert out["title"] == "Forged document or electronic record and using it as genuine"
    assert out["text"] == (
        "(1) A false document is designated a forged document. (2) Whoever uses it"
    )
    for key in record:
        if key not in ("title", "text"):
            assert out[key] == record[key]
    assert record["title"].endswith("record. and using it as genuine")  # input not mutated


def test_clean_is_idempotent():
    text = "shall 3*[extend 4*[to India]] (b)of house- breaking cogniz- 1005 ance  6****."
    once = cs.clean_text(text)
    assert cs.clean_text(once) == once


def test_main_backs_up_and_rewrites(tmp_path, capsys):
    sections = tmp_path / "sections"
    sections.mkdir()
    rows = [
        {
            "id": "IPC-467",
            "title": "Forgery of valuable security, will, etc",
            "text": "punished with 1 *[imprisonment for life]",
        },
        {"id": "IPC-1", "title": "Title", "text": "Unchanged text."},
    ]
    path = sections / "all_sections.jsonl"
    path.write_text("".join(json.dumps(r) + "\n" for r in rows), encoding="utf-8")

    assert cs.main(["--data-dir", str(tmp_path), "--samples", "1"]) == 0
    backup = sections / "all_sections.raw.jsonl"
    assert [json.loads(line) for line in backup.read_text(encoding="utf-8").splitlines()] == rows
    cleaned = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
    assert cleaned[0]["text"] == "punished with imprisonment for life"
    assert cleaned[1] == rows[1]
    assert "changed: 1" in capsys.readouterr().out

    # A second run cleans from the backup again and gives the same file.
    first = path.read_text(encoding="utf-8")
    assert cs.main(["--data-dir", str(tmp_path), "--samples", "0"]) == 0
    assert path.read_text(encoding="utf-8") == first
