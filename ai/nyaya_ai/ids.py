"""Section ID parsing, shared by the AI module and the backend.

IDs look like IPC-302, BNS-103(1) or Constitution-21 (docs/01_AI_PLAYBOOK.md, Appendix A).

The text is split into tokens, then each run of section numbers ("302, 304B and 34") is matched
with the law written just after it ("302/34 IPC") or just before it ("IPC 302"). Numbers with no
law, and sections of other Acts, are ignored.
"""

import re
from typing import NamedTuple

LAWS = ["IPC", "CrPC", "IEA", "BNS", "BNSS", "BSA", "Constitution"]

# Longest alias first, so that BNSS is never read as BNS.
_LAW_ALIASES = {
    "BNSS": r"B\.\s?N\.\s?S\.\s?S\.?|BNSS|Bharatiya\s+Nagarik\s+Suraksha\s+Sanhita",
    "BNS": r"B\.\s?N\.\s?S\.?|BNS|Bharatiya\s+Nyaya\s+Sanhita",
    "BSA": r"B\.\s?S\.\s?A\.?|BSA|Bharatiya\s+Sakshya\s+Adhiniyam",
    "CrPC": r"Cr\.?\s?P\.\s?C\.?|Cr\.?\s?PC|Code\s+of\s+Criminal\s+Procedure"
    r"|Criminal\s+Procedure\s+Code",
    "IPC": r"I\.\s?P\.\s?C\.?|IPC|(?:Indian\s+)?Penal\s+Code",
    "IEA": r"I\.\s?E\.\s?A\.?|IEA|(?:Indian\s+)?Evidence\s+Act",
    "Constitution": r"Constitution(?:\s+of\s+India)?",
}
_LAW = "|".join(f"(?P<{code}>{alias})" for code, alias in _LAW_ALIASES.items())
_ANY_LAW = "|".join(_LAW_ALIASES.values())
_ARTICLE = r"(?:Articles?|Arts?\.?)"

# Not section numbers: "34 years old", "3rd", "10%".
_NOT_A_SECTION = (
    r"(?!\s*%|(?:st|nd|rd|th)\b"
    r"|\s*-?\s*(?:years?|months?|weeks?|days?|hours?|minutes?|persons?|lakhs?|crores?|rupees)\b)"
)

_TOKEN = re.compile(
    rf"""
      \s+
    | (?P<LAW>(?:{_LAW})(?![A-Za-z]) (?:\s*,?\s*\(?(?:18|19|20)\d\d\)?(?!\d))? )   # IPC, 1860
    | (?P<ART>{_ARTICLE}(?![A-Za-z]))
    | (?P<SEC>(?:u\s?/\s?(?:ss?|secs?)|sections?|secs?|ss?)\.?(?![A-Za-z])|§+)
    | (?P<NUM>
        (?P<digits>[1-9]\d{{0,2}}) {_NOT_A_SECTION}
        (?: (?P<suffix>[A-Z]{{1,2}} | -[A-Z] | \s(?-i:[A-Z])(?=\s+(?:(?:of|the)\s+)*(?:{_ANY_LAW})))
            (?![A-Za-z0-9])
          | (?![A-Za-z0-9]) | (?={_ANY_LAW}) )
        (?!\.\d)
        (?: \s?\((?P<sub>\d+)\) )?
        (?: \s?\((?:[a-z]{{1,2}}|[ivx]{{1,5}}|\d{{1,2}})\) )*             # clauses: 300(a)
        (?: \s*,?\s*Part[\s-]*(?:I{{1,2}}|[12])(?![A-Za-z0-9]) )?       # 304 Part II
      )
    | (?P<SEP>(?:read\s+with|r\s?/\s?w\.?|r\.\s?w\.?|along\s?with|as\s+well\s+as|and|or|to)
        (?![A-Za-z]) | [/&] )
    | (?P<OF>(?:of|the|under|in)(?![A-Za-z]))
    | (?P<DASH>[-–—:])
    | (?P<SOFT>[,(])
    | (?P<OTHER>Schedules?\s+\d+|\w+(?:\.\d+)*|.)                  # Schedule 7 is not Article 7
    """,
    re.IGNORECASE | re.VERBOSE | re.DOTALL,
)

_KINDS = ("LAW", "ART", "SEC", "NUM", "SEP", "OF", "DASH", "SOFT", "OTHER")

# Another Act named right after a number: "5 of the Limitation Act", "27 Arms Act", "151 CPC".
_OTHER_ACT_WORD = (
    r"(?:Act|Rules|Regulations?|Ordinance|Code|Order|Convention|Covenant|Treaty|Charter)\b"
)
_OTHER_ACT = re.compile(
    rf"""
    \s*,?\s*
    (?: (?:of|under)\s+
        (?: (?!(?:under|read|was|were|is|are|for|by|with|which|that)\b) [\w&'()/-]+,?\s+ ){{1,9}}?
        {_OTHER_ACT_WORD}
      | (?-i:(?:[A-Z][\w&.]*\s+){{1,4}}?{_OTHER_ACT_WORD})
      | (?:(?:of|the|under)\s+)*
        (?-i:CPC|C\.P\.C|DTAA|NDPS|POCSO|PMLA|UAPA|MCOCA|TADA|POTA|NI|SC/ST)\b
    )
    """,
    re.IGNORECASE | re.VERBOSE,
)

# The Constitution has 12 schedules; their IDs look like Constitution-Schedule_7.
_ORDINALS = (
    "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth".split()
)
_SCHEDULE = re.compile(
    rf"""
    (?:Constitution[\s-]+)? (?:the\s+)?
    (?: Schedule[\s_-]*(?P<number>\d+)
      | (?:(?P<ordinal>\d+)(?:st|nd|rd|th) | (?P<word>{"|".join(_ORDINALS)}))\s+Schedule )
    (?:\s*,?\s*(?:(?:of|to)\s+)?(?:the\s+)?Constitution(?:\s+of\s+India)?)?
    """,
    re.IGNORECASE | re.VERBOSE,
)


class _Token(NamedTuple):
    kind: str
    value: str  # law code for LAW, "498A" / "103(1)" for NUM, lower-case text otherwise
    end: int  # position in the text


class _Run(NamedTuple):
    """Section numbers joined by commas, "and", "/", "read with"..."""

    groups: list[tuple[str, list[str]]]  # (SEC, ART or "", numbers); new group at each such word
    next: int  # index of the token after the run


def _tokenise(text: str) -> list[_Token]:
    tokens = []
    for m in _TOKEN.finditer(text):
        kind = next((k for k in _KINDS if m[k] is not None), None)
        if kind is None:  # whitespace
            continue
        if kind == "LAW":
            value = next(code for code in LAWS if m[code] is not None)
        elif kind == "NUM":
            suffix = (m["suffix"] or "").strip(" -\t\r\n").upper()
            value = m["digits"] + suffix + (f"({m['sub']})" if m["sub"] else "")
        else:
            value = m[0].lower()
        tokens.append(_Token(kind, value, m.end()))
    return tokens


def _skip(tokens: list[_Token], i: int, *kinds: str) -> int:
    while i < len(tokens) and tokens[i].kind in kinds:
        i += 1
    return i


def _parse_run(tokens: list[_Token], i: int) -> _Run | None:
    groups: list[tuple[str, list[str]]] = []
    end = i
    while True:
        # "under Section 34": filler words are fine only before "Section" or "Article".
        start = _skip(tokens, i, "OF") if groups else i
        number = _skip(tokens, start, "SEC", "ART")
        lead = tokens[number - 1].kind if number > start else ""
        if not lead and start != i:
            break
        if number >= len(tokens) or tokens[number].kind != "NUM":
            break
        if lead or not groups:
            groups.append((lead, []))
        groups[-1][1].append(tokens[number].value)
        end = number + 1
        i = _skip(tokens, end, "SEP", "SOFT", "DASH")
        if i == end or any(t.value == "(" for t in tokens[end:i]):
            break
    return _Run(groups, end) if groups else None


def _law_after(tokens: list[_Token], run: _Run, has_law: bool) -> tuple[str | None, int]:
    """Return the law written after the run and the index of the token after that law."""
    # No dash here: in headnotes it separates topics ("s.499 – Constitution of India – Art. 19"),
    # and the law there comes before its numbers ("Penal Code, 1860 – s.302").
    i = _skip(tokens, run.next, "OF", "SOFT")
    if i >= len(tokens) or tokens[i].kind != "LAW":
        return None, run.next
    gap = tokens[run.next : i]
    law, after = tokens[i].value, i + 1

    # "Section 302, BNS 103": the law belongs to the number after it.
    if (has_law or any(t.kind == "SOFT" for t in gap)) and _parse_run(
        tokens, _skip(tokens, after, "DASH")
    ):
        return None, run.next
    # A bare number is weak evidence: accept "302 IPC" and "302 of the IPC", but not
    # "a fine of 500 under the IPC" or "5 Constitution benches".
    if not has_law and not any(lead for lead, _ in run.groups):
        words = {t.value for t in gap}
        if words & {"under", "in"} or (law == "Constitution" and "of" not in words):
            return None, run.next
    return law, after


def _resolve(
    run: _Run, before: str | None, after: str | None, other_act: bool
) -> list[tuple[str | None, str]]:
    """Pair every number in the run with its law (None = unknown, ignored)."""
    laws = [
        ["Constitution" if lead == "ART" else before] * len(numbers) for lead, numbers in run.groups
    ]
    last_lead = run.groups[-1][0]
    last = laws[-1]

    if after == "Constitution" and any(lead == "ART" for lead, _ in run.groups):
        pass  # "Section 302 and Article 21 of the Constitution"
    elif after:
        # The law after the run covers every number that has no law yet...
        laws = [[law or after for law in group] for group in laws]
        # ...and the end of the run: "IPC 302, 103 BNS", "Article 21 and 302 IPC".
        if len(laws) > 1:
            laws[-1] = [after] * len(last)
        elif len(last) > 1 or last_lead == "ART":
            laws[-1][-1] = after
    elif other_act:
        if last_lead:
            laws[-1] = [None] * len(last)
        elif len(last) > 1:
            last[-1] = None

    return [
        (law, number)
        for group, (_, numbers) in zip(laws, run.groups, strict=True)
        for law, number in zip(group, numbers, strict=True)
    ]


def find_section_ids(text: str) -> list[str]:
    """Return every section ID in the text, in order of appearance, without duplicates."""
    tokens = _tokenise(text)
    found: dict[str, None] = {}
    before: str | None = None  # law just read, waiting for a number
    soft = False  # a comma or bracket follows that law
    i = 0
    while i < len(tokens):
        token = tokens[i]
        if token.kind == "LAW":
            before, soft = token.value, False
            i += 1
            continue
        run = _parse_run(tokens, i)
        if run is None:
            if token.kind == "SOFT":
                soft = True
            elif token.kind != "DASH":
                before = None
            i += 1
            continue

        first_lead = run.groups[0][0]
        if soft and not first_lead:  # "the IPC, 34 of them"
            before = None
        has_law = before is not None or first_lead == "ART"
        after, next_i = _law_after(tokens, run, has_law)
        if soft and after:  # "under the IPC, Section 438 CrPC"
            before = None
        other_act = after is None and _OTHER_ACT.match(text, tokens[run.next - 1].end) is not None
        for law, number in _resolve(run, before, after, other_act):
            if law:
                found[f"{law}-{number}"] = None
        before, soft = None, False
        i = next_i
    return list(found)


def normalize_law(s: str) -> str | None:
    """Return the law code for a name or abbreviation: "Cr.P.C." -> "CrPC"."""
    name = s.strip()
    if re.fullmatch(_ARTICLE, name, re.IGNORECASE):
        return "Constitution"
    for code, alias in _LAW_ALIASES.items():
        if re.fullmatch(alias, name, re.IGNORECASE):
            return code
    return None


def _normalize_schedule(s: str) -> str | None:
    m = _SCHEDULE.fullmatch(s.strip())
    if m is None:
        return None
    if m["word"]:
        number = _ORDINALS.index(m["word"].lower()) + 1
    else:
        number = int(m["number"] or m["ordinal"])
    return f"Constitution-Schedule_{number}" if 1 <= number <= len(_ORDINALS) else None


def normalize_section_id(s: str) -> str | None:
    """Return the one section ID in the text ("ipc 302" -> "IPC-302").

    Also accepts a Constitution schedule on its own ("Seventh Schedule" ->
    "Constitution-Schedule_7"). Returns None if there is no section, or more than one.
    """
    if schedule := _normalize_schedule(s):
        return schedule
    ids = find_section_ids(s)
    return ids[0] if len(ids) == 1 else None


def base_id(sid: str) -> str:
    """Remove the subsection: "BNS-103(1)" -> "BNS-103"."""
    return sid.split("(", 1)[0]


def display(sid: str) -> str:
    """Return the text shown to users: "BNS 103(1)", "Article 21"."""
    law, _, number = sid.partition("-")
    if law == "Constitution":
        return number.replace("_", " ") if number.startswith("Schedule") else f"Article {number}"
    return f"{law} {number}"
