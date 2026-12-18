"""Clean OCR and gazette artefacts from the title and text of every section record.

Reads   $DATA_DIR/sections/all_sections.jsonl
Backup  $DATA_DIR/sections/all_sections.raw.jsonl (written once, before the first clean)
Writes  the cleaned records back to all_sections.jsonl

The script always cleans from the backup, so running it again gives the same result.
Only "title" and "text" change; ids and every other field are left exactly as they are.

Rules, applied in this order:
1. Footnote markers: "1*[", "1 *[", "6* [", "4[", "*[" lose the marker and the matching "]";
   omission markers such as "6****" are removed.
2. A word broken by a hyphen and a page number is joined: "cogniz- 1005 ance" -> "cognizance".
3. A hyphen followed by a space and a lowercase word is closed up: "house- breaking" ->
   "house-breaking". "who- First" (capital) is left alone.
4. A clause marker gets a space before the next word: "(b)of" -> "(b) of", "(3)If" -> "(3) If".
5. Titles only: ". and" -> " and" ("electronic record. and using" -> "electronic record and using").
6. Runs of whitespace become one space; leading and trailing space is removed.

Usage:  python scripts/clean_sections.py [--data-dir PATH] [--samples 10]
"""

from __future__ import annotations

import argparse
import json
import random
import re
import shutil
import sys
from pathlib import Path

CLEANED_FIELDS = ("title", "text")

# A footnote opener: a number and/or stars right before "[", e.g. "1*[", "1 *[", "6* [", "4[", "*[".
# Not after a letter, digit, "(" or "[" so that "(5 of 1908 )" or "x[" are never touched.
_FOOTNOTE_OPEN = re.compile(r"(?<![\w(\[])(?:\d+\s*\*+|\d+|\*+)\s*\[")
# An omitted-text marker: a footnote number followed by two or more stars, e.g. "6****".
_OMISSION = re.compile(r"\s*(?<![\w*])\d+\*{2,}(?!\s?\[)")
# "cogniz- 1005 ance": a word split across a page, with the page number in between.
_PAGE_BREAK = re.compile(r"([A-Za-z])-\s+\d{1,4}\s+([a-z])")
# "house- breaking": a hyphenated word with a stray space after the hyphen.
_HYPHEN_SPACE = re.compile(r"([A-Za-z])-\s+([a-z])")
# "(b)of", "(3)If", "(iv)such", "(1A)The": a clause marker glued to the next word.
_CLAUSE = re.compile(
    r"(?<![\w)])(\((?:\d{1,3}[A-Z]?|[ivxlc]{1,6}|[a-zA-Z]{1,2})\))(?=[A-Za-z\"“'‘])"
)
# Titles: "record. and using" -> "record and using".
_TITLE_DOT_AND = re.compile(r"\.\s+and\b")
_SPACES = re.compile(r"\s+")


def _matching_close(text: str, open_idx: int) -> int:
    """Index of the "]" that closes the "[" at open_idx, or -1 if it is never closed."""
    depth = 0
    for i in range(open_idx, len(text)):
        if text[i] == "[":
            depth += 1
        elif text[i] == "]":
            depth -= 1
            if depth == 0:
                return i
    return -1


def remove_footnotes(text: str) -> str:
    """Drop footnote openers with their matching "]", and omission markers like "6****"."""
    while True:
        m = _FOOTNOTE_OPEN.search(text)
        if not m:
            break
        bracket = m.end() - 1
        close = _matching_close(text, bracket)
        if close >= 0:
            text = text[: m.start()] + text[m.end() : close] + text[close + 1 :]
        else:
            text = text[: m.start()] + text[m.end() :]
    return _OMISSION.sub("", text)


def join_page_breaks(text: str) -> str:
    """"cogniz- 1005 ance" -> "cognizance"."""
    return _PAGE_BREAK.sub(r"\1\2", text)


def close_hyphen_spaces(text: str) -> str:
    """"house- breaking" -> "house-breaking" (only when the second part is lowercase)."""
    return _HYPHEN_SPACE.sub(r"\1-\2", text)


def space_clause_markers(text: str) -> str:
    """"(b)of" -> "(b) of"."""
    return _CLAUSE.sub(r"\1 ", text)


def fix_title_dot_and(title: str) -> str:
    """"Forged document or electronic record. and using it" -> "... record and using it"."""
    return _TITLE_DOT_AND.sub(" and", title)


def collapse_spaces(text: str) -> str:
    return _SPACES.sub(" ", text).strip()


def clean_text(text: str, *, is_title: bool = False) -> str:
    """Apply every rule, in order, to one title or text value."""
    if not text:
        return text
    text = remove_footnotes(text)
    text = join_page_breaks(text)
    text = close_hyphen_spaces(text)
    text = space_clause_markers(text)
    if is_title:
        text = fix_title_dot_and(text)
    return collapse_spaces(text)


def clean_record(record: dict) -> dict:
    """A copy of the record with title and text cleaned; every other field is unchanged."""
    out = dict(record)
    for field in CLEANED_FIELDS:
        value = out.get(field)
        if isinstance(value, str):
            out[field] = clean_text(value, is_title=(field == "title"))
    return out


def read_jsonl(path: Path) -> list[dict]:
    with path.open(encoding="utf-8") as fh:
        return [json.loads(line) for line in fh if line.strip()]


def write_jsonl(path: Path, records: list[dict]) -> None:
    tmp = path.with_suffix(path.suffix + ".tmp")
    with tmp.open("w", encoding="utf-8", newline="\n") as fh:
        for r in records:
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    tmp.replace(path)


def _short(s: str, width: int = 220) -> str:
    return s if len(s) <= width else s[: width - 1] + "…"


def main(argv: list[str] | None = None) -> int:
    from nyaya_ai import config  # imported here so the tests need no .env or data

    parser = argparse.ArgumentParser(description=__doc__.split("\n", 1)[0])
    parser.add_argument("--data-dir", type=Path, default=config.DATA_DIR)
    parser.add_argument("--samples", type=int, default=10, help="before/after samples to print")
    parser.add_argument("--seed", type=int, default=0)
    args = parser.parse_args(argv)

    path = args.data_dir / "sections" / "all_sections.jsonl"
    backup = path.with_name("all_sections.raw.jsonl")
    if not path.exists() and not backup.exists():
        print(f"Not found: {path}", file=sys.stderr)
        return 1
    if backup.exists():
        print(f"Backup exists, cleaning from it: {backup}")
    else:
        shutil.copy2(path, backup)
        print(f"Backup written: {backup}")

    records = read_jsonl(backup)
    cleaned = [clean_record(r) for r in records]

    changed: list[tuple[str, str, str, str]] = []  # (id, field, before, after)
    changed_ids: set[str] = set()
    for before, after in zip(records, cleaned, strict=True):
        assert {k: v for k, v in before.items() if k not in CLEANED_FIELDS} == {
            k: v for k, v in after.items() if k not in CLEANED_FIELDS
        }, f"non-text field changed in {before.get('id')}"
        for field in CLEANED_FIELDS:
            if before.get(field) != after.get(field):
                changed.append((before["id"], field, before[field], after[field]))
                changed_ids.add(before["id"])

    write_jsonl(path, cleaned)
    print(f"Records: {len(records)}  changed: {len(changed_ids)}  "
          f"(titles: {sum(f == 'title' for _, f, _, _ in changed)}, "
          f"texts: {sum(f == 'text' for _, f, _, _ in changed)})")
    print(f"Written: {path}")

    rng = random.Random(args.seed)
    for rid, field, before, after in rng.sample(changed, min(args.samples, len(changed))):
        # Show the first place the two versions differ.
        i = next((k for k, (a, b) in enumerate(zip(before, after, strict=False)) if a != b), 0)
        start = max(0, i - 60)
        print(f"\n[{rid}] {field}")
        print(f"  before: {_short(before[start:])}")
        print(f"  after:  {_short(after[start:])}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
