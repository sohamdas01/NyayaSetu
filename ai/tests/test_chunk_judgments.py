"""Tests for scripts/chunk_judgments.py (step A3). They need the [ml] extra, not the data."""

import importlib.util
import re
from pathlib import Path

import pytest

pd = pytest.importorskip("pandas")
pymupdf = pytest.importorskip("pymupdf")
pytest.importorskip("tqdm")

from nyaya_ai import mapping  # noqa: E402

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "chunk_judgments.py"
spec = importlib.util.spec_from_file_location("chunk_judgments", SCRIPT)
cj = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cj)


class WordTokenizer:
    """Stands in for the BGE-M3 tokenizer: one token per word."""

    def __call__(self, text, add_special_tokens=False, return_offsets_mapping=False):
        def encode(t):
            spans = [m.span() for m in re.finditer(r"\S+", t)]
            out = {"input_ids": list(range(len(spans)))}
            if return_offsets_mapping:
                out["offset_mapping"] = spans
            return out

        if isinstance(text, list):
            return {"input_ids": [encode(t)["input_ids"] for t in text]}
        return encode(text)


@pytest.fixture
def word_tokens(monkeypatch):
    monkeypatch.setattr(cj, "_tokenizer", WordTokenizer())


def words(n, start=0):
    return " ".join(f"w{i}" for i in range(start, start + n))


# --- outcome --------------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("disposal", "outcome"),
    [
        ("Appeal(s) allowed", "Appeal allowed"),
        ("Case Allowed", "Appeal allowed"),
        ("Dismissed", "Appeal dismissed"),
        ("Case Partly allowed", "Partly allowed"),
        ("Disposed off", "Disposed of"),
        ("Matter referred to larger bench", "Unknown"),
    ],
)
def test_outcome_from_metadata(disposal, outcome):
    assert cj.outcome_of(disposal, ["The appeal is dismissed."]) == outcome


@pytest.mark.parametrize(
    ("ending", "outcome"),
    [
        ("The appeal is partly allowed to this extent.", "Partly allowed"),
        (
            "Accordingly, the appeals are allowed. Pending applications are disposed of.",
            "Appeal allowed",
        ),
        ("Result of the case: Appeal allowed.", "Appeal allowed"),
        ("The appeal fails and is dismissed.", "Appeal dismissed"),
        ("The writ petition is disposed of.", "Disposed of"),
        ("We order accordingly.", "Unknown"),
    ],
)
def test_outcome_from_last_paragraphs(ending, outcome):
    paragraphs = ["The appeal is allowed.", "x", "y", "z", ending]  # only the last 3 count
    assert cj.outcome_of("", paragraphs) == outcome


# --- text cleaning --------------------------------------------------------------------------


def test_fix_characters():
    assert cj._fix_characters("Hon�ble Court � s.4 IPC") == "Hon'ble Court - s.4 IPC"


def test_join_lines_undoes_hyphenation_only_for_known_words():
    vocabulary = {"accordance", "respondents", "land"}
    assert cj._join_lines(["in accor-", "dance with"], vocabulary) == "in accordance with"
    assert cj._join_lines(["the respondents-", "land owners"], vocabulary) == (
        "the respondents-land owners"
    )


def test_split_paragraphs_on_numbers():
    lines = [
        "STATE v. X",
        "1. The appellant was convicted",
        "under Section 302 IPC.",
        "2. The High Court upheld",
        "the conviction.",
        "3. We agree.",
    ]
    assert cj._split_paragraphs(lines, set()) == [
        "STATE v. X",
        "1. The appellant was convicted under Section 302 IPC.",
        "2. The High Court upheld the conviction.",
        "3. We agree.",
    ]


TOPICS = "appeal bail motive alibi delay evidence intent witness remand sentence".split()


def test_extract_paragraphs_drops_headers_and_moves_footnotes(tmp_path):
    pdf = tmp_path / "judgment.pdf"
    doc = pymupdf.open()
    for n in range(3):
        page = doc.new_page(width=612, height=792)
        page.insert_text((140, 110), str(101 + n), fontsize=11)
        page.insert_text((200, 110), "STATE OF X v. Y", fontsize=11)
        page.insert_text((140, 160), "SUPREME COURT REPORTS", fontsize=11)
        y = 200
        for p in range(3):
            no = 3 * n + p + 1
            page.insert_text((140, y), f"{no}. The {TOPICS[no]} was argued", fontsize=11)
            page.insert_text((140, y + 14), f"under Section {300 + no} IPC.", fontsize=11)
            y += 40
        page.insert_text((140, 700), f"{n + 1} See the {TOPICS[n]} footnote.", fontsize=8)
    doc.save(pdf)

    body, footnotes, pages = cj.extract_paragraphs(pdf)
    assert pages == 3
    # The last body line of each page has the same shape ("under Section ### IPC.") but is kept:
    # only the header and footer zones are checked for repeats.
    assert body == [
        f"{no}. The {TOPICS[no]} was argued under Section {300 + no} IPC." for no in range(1, 10)
    ]
    assert footnotes == [f"{n + 1} See the {TOPICS[n]} footnote." for n in range(3)]


# --- chunks ---------------------------------------------------------------------------------


def test_make_chunks_respects_limits_and_overlaps(word_tokens):
    paragraphs = [words(120, start=1000 * i) for i in range(10)] + [words(1200, start=99000)]
    chunks = cj.make_chunks(paragraphs)
    sizes = [len(c["text"].split()) for c in chunks]
    assert max(sizes) <= cj.MAX_TOKENS
    assert all(size >= cj.MIN_TOKENS for size in sizes[:-1])  # only the last may be short
    for previous, chunk in zip(chunks, chunks[1:], strict=False):
        overlap = previous["text"].split()[-cj.OVERLAP_TOKENS :]
        assert chunk["text"].split()[: cj.OVERLAP_TOKENS] == overlap
    assert chunks[0]["para_from"] == 1
    assert chunks[-1]["para_to"] == 11
    # Every word of every paragraph is in some chunk.
    assert set(" ".join(paragraphs).split()) <= {w for c in chunks for w in c["text"].split()}


def test_make_chunks_short_judgment_is_one_chunk(word_tokens):
    chunks = cj.make_chunks(["1. Short.", "2. Also short."])
    assert chunks == [{"para_from": 1, "para_to": 2, "text": "1. Short.\n\n2. Also short."}]


# --- sections and case IDs ------------------------------------------------------------------


def test_tag_sections_expands_both_ways(tmp_path):
    (tmp_path / mapping.LOOKUP_FILE).write_text(
        "ipc_section,bns_section,subject,change_type\n302,103(1),Murder,no_change\n",
        encoding="utf-8",
    )
    (tmp_path / mapping.REVERSE_FILE).write_text(
        "bns_section,bns_base,subject,ipc_sections,change_type,change_summary,source\n"
        "318(4),318,Cheating,420,modified,,\n",
        encoding="utf-8",
    )
    mapping.load(tmp_path)
    try:
        cited, everything = cj.tag_sections(
            "convicted under Section 302 IPC; Section 318(4) BNS; Section 438 CrPC"
        )
    finally:
        mapping._maps = None
    assert cited == ["IPC-302", "BNS-318(4)", "CrPC-438"]
    assert everything == ["IPC-302", "BNS-318(4)", "CrPC-438", "BNS-103(1)", "IPC-420"]


def test_case_ids_are_stable_across_runs(tmp_path):
    ids_file = tmp_path / "case_ids.csv"

    def meta(rows):
        frame = pd.DataFrame(rows, columns=["pdf", "date", "source_id"])
        frame["date_parsed"] = pd.to_datetime(frame["date"])
        return frame.sort_values(["date_parsed", "pdf"]).reset_index(drop=True)

    first = meta(
        [
            ("b.pdf", "2024-03-01", "2024 INSC 2"),
            ("a.pdf", "2024-01-01", None),
            ("c.pdf", "2023-05-05", "2023 INSC 9"),
        ]
    )
    assert cj.assign_case_ids(first, ids_file) == ["SC-2023-0001", "SC-2024-0001", "SC-2024-0002"]

    # A new judgment dated earlier than the others gets the next free number, not 0001.
    second = meta(
        [
            *first[["pdf", "date", "source_id"]].itertuples(index=False),
            ("d.pdf", "2023-12-31", None),
        ]
    )
    ids = dict(zip(second["pdf"], cj.assign_case_ids(second, ids_file), strict=True))
    assert ids == {
        "c.pdf": "SC-2023-0001",
        "d.pdf": "SC-2023-0002",
        "a.pdf": "SC-2024-0001",
        "b.pdf": "SC-2024-0002",
    }
    assert ids_file.read_text(encoding="utf-8").splitlines()[:3] == [
        "case_id,source_id,pdf",
        "SC-2023-0001,2023 INSC 9,c.pdf",
        "SC-2023-0002,,d.pdf",
    ]
