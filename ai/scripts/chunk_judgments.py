"""Step A3: chunk the Supreme Court judgments and tag the sections they cite.

Reads   data/judgments/metadata/*.parquet and data/judgments/pdfs/**/<path>_EN.pdf
Writes  data/chunks.jsonl                  one JSON object per chunk
        data/judgments/paragraphs.jsonl    case_id, no, text (for the backend's case page)
        data/judgments/case_ids.csv        case_id, source_id, pdf (stable across re-runs)
        data/judgments/skipped.csv         PDFs that failed or had no text

Run from ai/ with the virtual env active:
    python scripts/chunk_judgments.py              # all judgments
    python scripts/chunk_judgments.py --limit 50   # quick check on 50 PDFs
"""

import argparse
import csv
import json
import logging
import multiprocessing as mp
import os
import random
import re
import statistics
import sys
import time
from collections import Counter, deque
from pathlib import Path
from typing import NamedTuple

import pandas as pd
import pymupdf
from tqdm import tqdm

from nyaya_ai import config, mapping
from nyaya_ai.ids import find_section_ids

# Metadata column names (from inspecting the parquet files).
COLS = {
    "title": "title",
    "date": "decision_date",  # dd-mm-yyyy
    "bench": "judge",  # comma-separated names
    "disposal": "disposal_nature",  # often empty
    "source_id": "case_id",  # e.g. "2024 INSC 735"; empty or repeated for a few rows
    "citation": "citation",  # e.g. "[2024] 8 S.C.R. 670"; read but not written to the chunks
    "pdf": "path",  # the PDF is <path>_EN.pdf
}
DATE_FORMAT = "%d-%m-%Y"
PDF_SUFFIX = "_EN.pdf"

TOKENIZER = "BAAI/bge-m3"
MAX_TOKENS = 500  # per chunk, overlap included
MIN_TOKENS = 300
OVERLAP_TOKENS = 50
MIN_CHARS_PER_PAGE = 200  # less than this on average: scanned PDF

# disposal_nature values -> contract outcomes. Anything else: "Unknown".
DISPOSAL_TO_OUTCOME = {
    "appeal(s) allowed": "Appeal allowed",
    "case allowed": "Appeal allowed",
    "dismissed": "Appeal dismissed",
    "dismissed as withdrawn": "Appeal dismissed",
    "rejected": "Appeal dismissed",
    "case partly allowed": "Partly allowed",
    "disposed off": "Disposed of",
    "ia disposed": "Disposed of",
    "directions issued": "Disposed of",
    "reference answered": "Disposed of",
}
# Phrases in the last 3 paragraphs, checked in this order (playbook A3, step 6).
TEXT_TO_OUTCOME = [
    (re.compile(r"\b(?:partly|partially) allowed\b", re.I), "Partly allowed"),
    (
        re.compile(r"\bappeals? (?:is|are|stands?|is hereby|are hereby) allowed\b", re.I),
        "Appeal allowed",
    ),
    (re.compile(r"\bResult of the case\s*:\s*Appeals?\s+allowed\b", re.I), "Appeal allowed"),
    (re.compile(r"\bdismissed\b", re.I), "Appeal dismissed"),
    (re.compile(r"\bdisposed of\b", re.I), "Disposed of"),
]

# --- text cleaning -------------------------------------------------------------------------

# Lines that are never judgment text.
NOISE_LINE = re.compile(
    r"""^(?:
        \d+                                         # page number
      | [A-H]                                       # SCR margin letters
      | (?:Digital\s+)?SUPREME\s+COURT\s+REPORTS
      | (?:\d+\s+)?\[\d{4}\]\s+(?:\d+\s+)?S\.?C\.?R\.?(?:\s+\d+)?(?:\s*:\s*\d{4}\s+INSC\s+\d+)?
        (?:\s+(?:Digital\s+)?Supreme\s+Court\s+Reports)?
      | (?:Signature\s+Not\s+Verified|Digitally\s+signed\s+by|Reason\s*:|Date\s*:\s*\d{4}\.).*
      | [\u2020*]?\s*Headnotes?\s+prepared\s+by\s*:.*         # "†Headnotes prepared by: ..."
      | \(?Verified\s+by\s*:.*
      | \(?Assisted\s+by\s*:?.*
    )$""",
    re.IGNORECASE | re.VERBOSE,
)
# The result line at the end of an SCR judgment ("Appeal dismissed.") and the editor's name
# printed just above it.
RESULT_LINE = re.compile(
    r"^(?:Result\s+of\s+the\s+case\s*:\s*)?[A-Z][\w ()/,.-]{0,60}?\b"
    r"(?:allowed|dismissed|disposed\s+of|answered|rejected|withdrawn|granted|quashed)\.?$",
    re.IGNORECASE,
)
EDITOR_NAME = re.compile(r"^[A-Z][a-z]+(?:\s+[A-Z][a-z.]*){1,3}$")
CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")
SUPERSCRIPT = 1  # PyMuPDF span flag: footnote markers in the text, such as "Section 90" + "6"
FOOTNOTE_SIZE = 0.9  # lines in a font this much smaller than the body text are footnotes
HEADER_ZONE = 4  # repeated lines are looked for in the first 4 and last 2 lines of a page
FOOTER_ZONE = 2
NUMBERED_PARA = re.compile(r"^\s*\d{1,3}\.\s")
SENTENCE_END = re.compile(r"(?<=[.?!])\s+(?=[A-Z(\"'])")


class Line(NamedTuple):
    top: float
    bottom: float
    left: float
    size: float  # font size of the line's longest span
    text: str
    footnote_start: bool  # begins with a footnote number in a smaller font


def _fix_characters(text: str) -> str:
    """The PDFs' fonts turn dashes and apostrophes into U+FFFD."""
    text = re.sub(r"(?<=[A-Za-z])\ufffd(?=[a-z])", "'", text)  # Hon'ble, appellant's
    text = text.replace("\ufffd", "-").replace("\u00a0", " ").replace("\t", " ")
    return CONTROL_CHARS.sub("", text).strip()


def _page_lines(page: pymupdf.Page) -> list[Line]:
    """The page's lines from top to bottom, without superscripts."""
    lines = []
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            spans = [s for s in line["spans"] if not s["flags"] & SUPERSCRIPT and s["text"].strip()]
            text = _fix_characters("".join(s["text"] for s in spans))
            if not text:
                continue
            size = max(spans, key=lambda s: len(s["text"].strip()))["size"]
            first = spans[0]
            marker = first["text"].strip().isdigit() and first["size"] < 0.75 * size
            x0, y0, _, y1 = line["bbox"]
            lines.append(Line(y0, y1, x0, size, text, marker))
    lines.sort(key=lambda line: (round(line.top), line.left))
    return lines


def _shape(text: str) -> str:
    return re.sub(r"\d+", "#", text)


def _running_header(lines: list[Line], page_height: float) -> float:
    """Bottom of the running header: a page number near the top of the page and the lines
    beside or just below it ("145  MANIK MAJUMDER v. DIPAK KUMAR SAHA / (DEAD) THROUGH LRS.").
    Returns 0 if the page has none."""
    for line in lines:
        if line.top > 0.25 * page_height:
            break
        if line.text.isdigit():
            return line.bottom + 1.5 * (line.bottom - line.top)
    return 0


def _repeated_lines(pages: list[list[Line]]) -> tuple[set[str], set[str]]:
    """Running headers and footers: lines repeated at the top or bottom of at least 15% of the
    pages. Not half: SCR headers alternate between odd and even pages, and change with the
    author when one PDF holds two judgments.

    Returns (header shapes, with digits ignored; footer lines, exact). Footers are matched
    exactly so that a body line such as "under Section 302 IPC." is never taken for one.
    """
    headers: Counter[str] = Counter()
    footers: Counter[str] = Counter()
    for lines in pages:
        headers.update({_shape(line.text) for line in lines[:HEADER_ZONE] if len(line.text) <= 100})
        footers.update({line.text for line in lines[-FOOTER_ZONE:] if len(line.text) <= 100})
    threshold = max(2, 0.15 * len(pages))
    return (
        {text for text, n in headers.items() if n >= threshold},
        {text for text, n in footers.items() if n >= threshold},
    )


def _join_lines(lines: list[str], vocabulary: set[str]) -> str:
    """Join wrapped lines, undoing end-of-line hyphenation only for words used elsewhere."""
    text = ""
    for line in lines:
        m = re.search(r"([A-Za-z]+)-$", text)
        first = re.match(r"[a-z]+", line)
        if m and first:
            joined = (m[1] + first[0]).lower()
            text = text[:-1] + line if joined in vocabulary else text + line
        else:
            text = f"{text} {line}" if text else line
    return re.sub(r"\s+", " ", text).strip()


def _split_paragraphs(lines: list[str], vocabulary: set[str]) -> list[str]:
    """Numbered paragraphs ("12. ...") where the judgment has them, else blank lines ("").

    Text before the first numbered paragraph (title, headnotes) has neither, so a short line
    ending in punctuation also ends a paragraph there.
    """
    numbered = sum(bool(NUMBERED_PARA.match(line)) for line in lines) >= 3
    widths = [len(line) for line in lines if line]
    short = 0.7 * statistics.median(widths) if widths else 0
    paragraphs: list[list[str]] = [[]]
    seen_number = False
    for line in lines:
        starts = numbered and NUMBERED_PARA.match(line)
        if starts or not line:
            seen_number = seen_number or bool(starts)
            paragraphs.append([])
        if line:
            paragraphs[-1].append(line)
        if (not numbered or not seen_number) and len(line) < short and line[-1:] in ".:;?)\"'":
            paragraphs.append([])
    joined = (_join_lines(p, vocabulary) for p in paragraphs if p)
    return [p for p in joined if len(p) > 1]


def extract_paragraphs(pdf: Path) -> tuple[list[str], list[str], int]:
    """Return a judgment's cleaned body paragraphs, its footnotes and its page count.

    Footnotes are taken out of the page flow so that they do not split paragraphs.
    """
    with pymupdf.open(pdf) as doc:
        pages = [_page_lines(page) for page in doc]
        heights = [page.rect.height for page in doc]
    sizes: Counter[float] = Counter()
    for line in (line for page in pages for line in page):
        sizes[round(line.size, 1)] += len(line.text)
    body_size = sizes.most_common(1)[0][0] if sizes else 0
    header_shapes, footer_lines = _repeated_lines(pages)

    body: list[str] = []
    footnotes: list[list[str]] = []
    for page, height in zip(pages, heights, strict=True):
        header_end = _running_header(page, height)
        top = {id(line) for line in page[:HEADER_ZONE]}
        bottom = {id(line) for line in page[-FOOTER_ZONE:]}
        kept = [
            line
            for line in page
            if line.top > header_end
            and not NOISE_LINE.match(line.text)
            and not (id(line) in top and _shape(line.text) in header_shapes)
            and not (id(line) in bottom and line.text in footer_lines)
        ]
        previous: Line | None = None
        first_footnote = True
        # The editor's name is followed by a line that was dropped, so look at the whole page.
        next_line = {id(a): b.text for a, b in zip(page, page[1:], strict=False)}
        for line in kept:
            following = next_line.get(id(line), "")
            if EDITOR_NAME.match(line.text) and (
                RESULT_LINE.match(following) or NOISE_LINE.match(following)
            ):
                continue
            is_result = bool(RESULT_LINE.match(line.text))
            if line.size < FOOTNOTE_SIZE * body_size and not is_result:
                # A new footnote starts at its number, and at the first one on each page.
                if line.footnote_start or first_footnote:
                    footnotes.append([])
                first_footnote = False
                footnotes[-1].append(line.text)
                continue
            # A gap of most of a line height is a blank line.
            if previous and line.top - previous.bottom > 0.8 * (line.bottom - line.top):
                body.append("")
            body.append(line.text)
            previous = line

    words = " ".join(body + [line for note in footnotes for line in note])
    vocabulary = {w.lower() for w in re.findall(r"[A-Za-z]+", words)}
    notes = [_join_lines(note, vocabulary) for note in footnotes]
    return _split_paragraphs(body, vocabulary), [n for n in notes if len(n) > 1], len(pages)


# --- chunking -------------------------------------------------------------------------------

_tokenizer = None


def _init_worker() -> None:
    global _tokenizer
    os.environ.setdefault("TRANSFORMERS_VERBOSITY", "error")
    from transformers import AutoTokenizer

    _tokenizer = AutoTokenizer.from_pretrained(TOKENIZER)


def _count(texts: list[str]) -> list[int]:
    if not texts:
        return []
    ids = _tokenizer(texts, add_special_tokens=False)["input_ids"]
    return [len(i) for i in ids]


def _split_long(text: str, limit: int) -> list[str]:
    """Split a paragraph into pieces of at most `limit` tokens, at sentence ends if possible."""
    pieces: list[str] = []
    for sentence in SENTENCE_END.split(text):
        enc = _tokenizer(sentence, add_special_tokens=False, return_offsets_mapping=True)
        offsets = enc["offset_mapping"]
        if len(offsets) <= limit:
            pieces.append(sentence)
            continue
        for start in range(0, len(offsets), limit):  # one very long sentence: cut by tokens
            window = offsets[start : start + limit]
            pieces.append(sentence[window[0][0] : window[-1][1]].strip())
    # Re-merge consecutive sentences up to the limit.
    merged: list[str] = []
    for piece, n in zip(pieces, _count(pieces), strict=True):
        if merged and merged[-1][1] + n + 1 <= limit:
            merged[-1] = (f"{merged[-1][0]} {piece}", merged[-1][1] + n + 1)
        else:
            merged.append((piece, n))
    return [p for p, _ in merged]


def _tail(text: str, tokens: int) -> str:
    """The last `tokens` tokens of a text, starting at a word boundary."""
    offsets = _tokenizer(text, add_special_tokens=False, return_offsets_mapping=True)[
        "offset_mapping"
    ]
    if len(offsets) <= tokens:
        return text
    start = offsets[-tokens][0]
    if start > 0 and not text[start - 1].isspace():  # inside a word: move to the next one
        space = text.find(" ", start)
        start = space + 1 if 0 <= space < len(text) - 1 else start
    return text[start:]


def make_chunks(paragraphs: list[str]) -> list[dict]:
    """Merge paragraphs into chunks of MIN_TOKENS-MAX_TOKENS tokens with an overlap.

    Returns dicts with para_from, para_to (1-based paragraph numbers) and text.
    """
    body_limit = MAX_TOKENS - OVERLAP_TOKENS  # room for the overlap from the previous chunk
    units: list[tuple[int, str, int]] = []  # (paragraph no, text, tokens)
    for no, (para, n) in enumerate(zip(paragraphs, _count(paragraphs), strict=True), start=1):
        if n <= body_limit:
            units.append((no, para, n))
        else:
            pieces = _split_long(para, body_limit)
            units.extend((no, p, c) for p, c in zip(pieces, _count(pieces), strict=True))

    min_body = MIN_TOKENS - OVERLAP_TOKENS
    groups: list[list[tuple[int, str, int]]] = []
    size = 0
    queue = deque(units)
    while queue:
        unit = queue.popleft()
        if groups and size + unit[2] <= body_limit:
            groups[-1].append(unit)
            size += unit[2]
            continue
        # The next paragraph does not fit. If the chunk is still too short, fill it with the
        # paragraph's first sentences and keep the rest for the next chunk.
        if groups and size < min_body:
            head, *rest = _split_long(unit[1], body_limit - size)
            if rest:
                counts = _count([head, *rest])
                groups[-1].append((unit[0], head, counts[0]))
                size += counts[0]
                queue.extendleft(
                    reversed([(unit[0], r, n) for r, n in zip(rest, counts[1:], strict=True)])
                )
                continue
        groups.append([unit])
        size = unit[2]
    # A short last group joins the one before it if that still fits.
    if len(groups) > 1 and sum(u[2] for u in groups[-2] + groups[-1]) <= body_limit:
        groups[-2] += groups.pop()

    chunks = []
    previous = ""
    for group in groups:
        # Pieces of one paragraph are joined with a space, paragraphs with a blank line.
        body = group[0][1]
        for (previous_no, _, _), (no, text, _) in zip(group, group[1:], strict=False):
            body += (" " if no == previous_no else "\n\n") + text
        text = f"{_tail(previous, OVERLAP_TOKENS)}\n\n{body}" if previous else body
        chunks.append({"para_from": group[0][0], "para_to": group[-1][0], "text": text})
        previous = body
    return chunks


# --- sections and outcome ------------------------------------------------------------------


def tag_sections(text: str) -> tuple[list[str], list[str]]:
    """Return (sections_cited, sections_all): what the judgment wrote, plus IPC<->BNS
    equivalents both ways. CrPC<->BNSS and IEA<->BSA are skipped: there are no maps for them."""
    cited = find_section_ids(text)
    expanded = dict.fromkeys(cited)
    for sid in cited:
        expanded.update(dict.fromkeys(mapping.equivalents(sid)))
    return cited, list(expanded)


def outcome_of(disposal: str | None, paragraphs: list[str]) -> str:
    if disposal and disposal.strip():
        return DISPOSAL_TO_OUTCOME.get(disposal.strip().lower(), "Unknown")
    ending = " ".join(paragraphs[-3:])
    return next((name for pattern, name in TEXT_TO_OUTCOME if pattern.search(ending)), "Unknown")


# --- one judgment (runs in a worker process) -----------------------------------------------


def process(case: dict) -> dict:
    """Return the judgment's metadata, paragraphs, chunks and chunk sizes in tokens,
    or {"case": ..., "error": ...}."""
    try:
        body, footnotes, pages = extract_paragraphs(Path(case["pdf_path"]))
        paragraphs = body + footnotes  # footnotes go after the judgment text
        chars = sum(len(p) for p in paragraphs)
        if chars < MIN_CHARS_PER_PAGE * max(pages, 1):
            return {"case": case, "error": f"scanned or empty: {chars} characters on {pages} pages"}
        cited, everything = tag_sections("\n".join(paragraphs))
        meta = {
            "case_id": case["case_id"],
            "source_id": case["source_id"],
            "title": case["title"],
            "date": case["date"],
            "year": case["year"],
            "bench": case["bench"],
            "outcome": outcome_of(case["disposal"], body),
            "sections_cited": cited,
            "sections_all": everything,
        }
        chunks = [
            {"chunk_id": f"{case['case_id']}-{no:03d}", **meta, "chunk_no": no, **chunk}
            for no, chunk in enumerate(make_chunks(paragraphs), start=1)
        ]
        paras = [
            {"case_id": case["case_id"], "no": no, "text": text}
            for no, text in enumerate(paragraphs, start=1)
        ]
        sizes = _count([c["text"] for c in chunks])
        return {"case": case, "meta": meta, "paragraphs": paras, "chunks": chunks, "sizes": sizes}
    except Exception as e:  # one bad PDF must not stop the run
        return {"case": case, "error": f"{type(e).__name__}: {e}"}


# --- metadata and case IDs ------------------------------------------------------------------


def _text(value: object) -> str | None:
    if value is None or pd.isna(value):
        return None
    text = re.sub(r"\s+", " ", str(value)).strip()
    return text or None


def load_cases(data_dir: Path) -> pd.DataFrame:
    """Metadata rows whose PDF exists, with stable case IDs."""
    files = sorted((data_dir / "judgments" / "metadata").glob("*.parquet"))
    if not files:
        sys.exit(f"No parquet files in {data_dir / 'judgments' / 'metadata'}")
    meta = pd.concat((pd.read_parquet(f) for f in files), ignore_index=True)

    pdf_dir = data_dir / "judgments" / "pdfs"
    pdfs = {p.name: p for p in pdf_dir.rglob(f"*{PDF_SUFFIX}")}
    meta["pdf"] = meta[COLS["pdf"]].astype(str).str.strip() + PDF_SUFFIX
    meta = meta[meta["pdf"].isin(pdfs)].drop_duplicates("pdf").copy()
    meta["pdf_path"] = meta["pdf"].map(lambda name: str(pdfs[name]))
    meta["date_parsed"] = pd.to_datetime(meta[COLS["date"]], format=DATE_FORMAT, errors="coerce")
    undated = meta["date_parsed"].isna().sum()
    if undated:
        print(f"Skipping {undated} rows with no valid date")
        meta = meta[meta["date_parsed"].notna()]
    meta = meta.sort_values(["date_parsed", "pdf"]).reset_index(drop=True)
    # A plain object column, so that a missing ID stays None (not pandas NA) in the JSON.
    meta["source_id"] = pd.Series(
        [_text(v) for v in meta[COLS["source_id"]]], index=meta.index, dtype=object
    )
    meta["case_id"] = assign_case_ids(meta, data_dir / "judgments" / "case_ids.csv")
    return meta


def assign_case_ids(meta: pd.DataFrame, ids_file: Path) -> list[str]:
    """Reuse the IDs in case_ids.csv (keyed by PDF); give new judgments the next free number
    of their year. Rows must already be sorted by date."""
    known: dict[str, str] = {}
    if ids_file.exists():
        with ids_file.open(encoding="utf-8", newline="") as f:
            known = {row["pdf"]: row["case_id"] for row in csv.DictReader(f)}
    last: Counter[int] = Counter()
    for case_id in known.values():
        _, year, n = case_id.split("-")
        last[int(year)] = max(last[int(year)], int(n))

    ids = []
    for pdf, date in zip(meta["pdf"], meta["date_parsed"], strict=True):
        if pdf not in known:
            last[date.year] += 1
            known[pdf] = f"SC-{date.year}-{last[date.year]:04d}"
        ids.append(known[pdf])

    rows = dict(zip(meta["pdf"], meta["source_id"], strict=True))
    with ids_file.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["case_id", "source_id", "pdf"])
        for pdf, case_id in sorted(known.items(), key=lambda item: item[1]):
            writer.writerow([case_id, _text(rows.get(pdf)) or "", pdf])
    return ids


def to_jobs(meta: pd.DataFrame) -> list[dict]:
    jobs = []
    for row in meta.to_dict("records"):
        bench = _text(row[COLS["bench"]]) or ""
        jobs.append(
            {
                "case_id": row["case_id"],
                "source_id": row["source_id"],
                "title": _text(row[COLS["title"]]),
                "date": row["date_parsed"].strftime("%Y-%m-%d"),
                "year": int(row["date_parsed"].year),
                "bench": [name.strip() for name in bench.split(",") if name.strip()],
                "disposal": _text(row[COLS["disposal"]]),
                "pdf": row["pdf"],
                "pdf_path": row["pdf_path"],
            }
        )
    return jobs


# --- main -----------------------------------------------------------------------------------


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--data-dir", type=Path, default=config.DATA_DIR)
    parser.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 2) - 1))
    parser.add_argument("--limit", type=int, help="process only the first N judgments")
    parser.add_argument("--seed", type=int, default=0, help="for the 3 sample chunks")
    args = parser.parse_args()
    data_dir: Path = args.data_dir.resolve()
    logging.basicConfig(level=logging.WARNING, format="%(levelname)s %(message)s")

    started = time.time()
    meta = load_cases(data_dir)
    print(f"{len(meta)} judgments with a PDF")
    jobs = to_jobs(meta)[: args.limit]

    mapping.load(data_dir / "mapping")
    _init_worker()  # downloads the tokenizer once, before the workers start

    chunks_file = data_dir / "chunks.jsonl"
    paras_file = data_dir / "judgments" / "paragraphs.jsonl"
    skipped_file = data_dir / "judgments" / "skipped.csv"
    totals: Counter[str] = Counter()
    outcomes: Counter[str] = Counter()
    with_sections = 0
    sizes: list[int] = []
    samples: list[dict] = []
    rng = random.Random(args.seed)
    skipped: list[tuple[str, str, str]] = []

    with (
        mp.Pool(args.workers, initializer=_init_worker) as pool,
        chunks_file.open("w", encoding="utf-8", newline="\n") as chunks_out,
        paras_file.open("w", encoding="utf-8", newline="\n") as paras_out,
    ):
        results = pool.imap(process, jobs, chunksize=4)  # in case_id order
        for result in tqdm(results, total=len(jobs), unit="pdf"):
            case = result["case"]
            if "error" in result:
                skipped.append((case["case_id"], case["pdf"], result["error"]))
                logging.warning(
                    "skipped %s (%s): %s", case["case_id"], case["pdf"], result["error"]
                )
                continue
            for para in result["paragraphs"]:
                paras_out.write(json.dumps(para, ensure_ascii=False) + "\n")
            for chunk in result["chunks"]:
                chunks_out.write(json.dumps(chunk, ensure_ascii=False) + "\n")
                totals["chunks"] += 1
                # Reservoir sample of 3 chunks.
                if len(samples) < 3:
                    samples.append(chunk)
                elif (j := rng.randrange(totals["chunks"])) < 3:
                    samples[j] = chunk
            sizes.extend(result["sizes"])
            totals["judgments"] += 1
            totals["paragraphs"] += len(result["paragraphs"])
            outcomes[result["meta"]["outcome"]] += 1
            with_sections += bool(result["meta"]["sections_cited"])

    with skipped_file.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["case_id", "pdf", "reason"])
        writer.writerows(skipped)

    done = totals["judgments"]
    print(f"\nDone in {time.time() - started:.0f} s")
    print(
        f"Judgments processed: {done} of {len(jobs)}; skipped: {len(skipped)} (see {skipped_file})"
    )
    print(f"Paragraphs: {totals['paragraphs']}   Chunks: {totals['chunks']}")
    if sizes:
        in_range = sum(MIN_TOKENS <= n <= MAX_TOKENS for n in sizes)
        print(
            f"Chunk tokens: median {statistics.median(sizes):.0f}, max {max(sizes)}; "
            f"{100 * in_range / len(sizes):.1f}% within {MIN_TOKENS}-{MAX_TOKENS}"
        )
    pct = 100 * with_sections / done if done else 0
    print(f"Judgments with sections_cited: {with_sections} ({pct:.1f}%)")
    print(f"Outcomes: {dict(outcomes.most_common())}")
    print(
        f"Wrote {chunks_file}\n      {paras_file}\n      {data_dir / 'judgments' / 'case_ids.csv'}"
    )
    for chunk in samples:
        print("\n" + "-" * 80)
        print(
            f"{chunk['chunk_id']} | {chunk['title']} | {chunk['date']} | {chunk['outcome']}\n"
            f"paragraphs {chunk['para_from']}-{chunk['para_to']}"
            f" | cited {chunk['sections_cited'][:8]}"
        )
        print(chunk["text"][:1200])


if __name__ == "__main__":
    main()
