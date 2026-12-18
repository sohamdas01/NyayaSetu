import pytest

from nyaya_ai.ids import (
    LAWS,
    base_id,
    display,
    find_section_ids,
    normalize_law,
    normalize_section_id,
)

# Every row of the table in docs/01_AI_PLAYBOOK.md, Appendix A.
APPENDIX_A = [
    ("IPC 302", ["IPC-302"]),
    ("Section 302 IPC", ["IPC-302"]),
    ("u/s 302/34 IPC", ["IPC-302", "IPC-34"]),
    ("Sections 302 and 34 of the Indian Penal Code", ["IPC-302", "IPC-34"]),
    ("Section 302 read with Section 34 IPC", ["IPC-302", "IPC-34"]),
    ("S. 498A IPC", ["IPC-498A"]),
    ("section 438 Cr.P.C.", ["CrPC-438"]),
    ("BNS 103(1)", ["BNS-103(1)"]),
    ("Section 480 BNSS", ["BNSS-480"]),
    ("Article 21", ["Constitution-21"]),
    ("Art. 21 of the Constitution", ["Constitution-21"]),
    ("Section 65B of the Evidence Act", ["IEA-65B"]),
    ("302 IPC and 103 BNS", ["IPC-302", "BNS-103"]),
    ("the appellant was 34 years old", []),
    ("Section 5 of the Limitation Act", []),
]

# Other forms that appear in judgments and user queries.
MORE_FORMS = [
    # several laws in one sentence
    ("IPC 302, 103 BNS", ["IPC-302", "BNS-103"]),
    ("IPC 302, 34, BNS 103", ["IPC-302", "IPC-34", "BNS-103"]),
    ("CrPC 41 / BNSS 35", ["CrPC-41", "BNSS-35"]),
    ("Article 21 and Section 302 IPC", ["Constitution-21", "IPC-302"]),
    ("Section 302 and Article 21 of the Constitution", ["Constitution-21"]),
    ("IPC Section 302 and Section 438 CrPC", ["IPC-302", "CrPC-438"]),
    ("under the IPC. Section 438 CrPC applies", ["CrPC-438"]),
    ("under the IPC, Section 438 CrPC applies", ["CrPC-438"]),
    # lists, punctuation and line breaks
    ("convicted u/s 302 and 34 IPC", ["IPC-302", "IPC-34"]),
    ("u/s.302 r/w 34 I.P.C.", ["IPC-302", "IPC-34"]),
    (
        "Sections 302, 304B, 498A and 34 of the IPC",
        ["IPC-302", "IPC-304B", "IPC-498A", "IPC-34"],
    ),
    ("Section 302, IPC", ["IPC-302"]),
    ("Section 302 of\nthe Indian\nPenal Code, 1860 (45 of 1860)", ["IPC-302"]),
    ("Articles 14, 19 and 21", ["Constitution-14", "Constitution-19", "Constitution-21"]),
    # suffixes, subsections, clauses and parts
    ("Sections 498-A and 304-B IPC", ["IPC-498A", "IPC-304B"]),
    ("Section 498 A IPC", ["IPC-498A"]),
    ("BNS 103 (1)", ["BNS-103(1)"]),
    ("Article 19(1)(a)", ["Constitution-19(1)"]),
    ("Section 300(a) of the IPC", ["IPC-300"]),
    ("Section 304 Part II IPC", ["IPC-304"]),
    # full names
    ("section 438 of the Code of Criminal Procedure, 1973", ["CrPC-438"]),
    ("Section 103 of the Bharatiya Nyaya Sanhita, 2023", ["BNS-103"]),
    ("Section 480 of the Bharatiya Nagarik Suraksha Sanhita", ["BNSS-480"]),
    ("Section 63 of the Bharatiya Sakshya Adhiniyam", ["BSA-63"]),
    # sections of other Acts
    ("IPC 302 and Section 5 of the Limitation Act", ["IPC-302"]),
    ("IPC 302 and 27 Arms Act", ["IPC-302"]),
    ("Section 302 IPC and Section 25 of the Arms Act, 1959", ["IPC-302"]),
    ("Article 137 of the Limitation Act", []),
    ("Section 151 of the Code of Civil Procedure", []),
    ("Article 6 of European Convention of Human Rights", []),
    ("Article 7 of the DTAA", []),
    # SCR headnotes: a dash separates topics, and the law comes first
    ("Penal Code, 1860 – s.302 – Murder", ["IPC-302"]),
    (
        "Exception 9 to s.499 – Constitution of India – Articles 19(1)(a)",
        ["Constitution-19(1)"],
    ),
    ("Article 21 and Article 14 of the International Covenant", ["Constitution-21"]),
    # numbers that are not sections
    ("under the IPC 34 years ago", []),
    ("fined Rs. 500 under the IPC", []),
    ("5 Constitution benches", []),
    ("on 12.03.2024 IPC was repealed", []),
    ("Schedule 7 of the Constitution", []),  # not Article 7
    # duplicates
    ("Section 302 IPC, then Section 34 IPC, then IPC 302", ["IPC-302", "IPC-34"]),
    ("", []),
]


@pytest.mark.parametrize(("text", "expected"), APPENDIX_A)
def test_find_section_ids_appendix_a(text, expected):
    assert find_section_ids(text) == expected


@pytest.mark.parametrize(("text", "expected"), MORE_FORMS)
def test_find_section_ids_more_forms(text, expected):
    assert find_section_ids(text) == expected


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("IPC-302", "IPC-302"),
        ("ipc-302", "IPC-302"),
        ("IPC302", "IPC-302"),
        ("ipc 302", "IPC-302"),
        ("  ipc 498a ", "IPC-498A"),
        ("bns-103(1)", "BNS-103(1)"),
        ("crpc-438", "CrPC-438"),
        ("constitution-21", "Constitution-21"),
        ("Section 302 IPC", "IPC-302"),
        ("302", None),
        ("Limitation Act 5", None),
        ("IPC 302 and 34", None),
        ("", None),
    ],
)
def test_normalize_section_id(text, expected):
    assert normalize_section_id(text) == expected


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Constitution-Schedule_7", "Constitution-Schedule_7"),
        ("constitution-schedule_12", "Constitution-Schedule_12"),
        ("Schedule 7 of the Constitution", "Constitution-Schedule_7"),
        ("Seventh Schedule", "Constitution-Schedule_7"),
        ("the Tenth Schedule to the Constitution of India", "Constitution-Schedule_10"),
        ("7th Schedule", "Constitution-Schedule_7"),
        ("Schedule 7", "Constitution-Schedule_7"),
        ("Constitution-Schedule_0", None),
        ("Constitution-Schedule_13", None),
        ("Schedule 13 of the Constitution", None),
        ("First Schedule of the Limitation Act", None),
    ],
)
def test_normalize_section_id_schedules(text, expected):
    assert normalize_section_id(text) == expected


def test_normalize_section_id_ordinal_schedules():
    words = "First Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth Eleventh Twelfth"
    ids = [normalize_section_id(f"{word} Schedule") for word in words.split()]
    assert ids == [f"Constitution-Schedule_{n}" for n in range(1, 13)]


@pytest.mark.parametrize(
    ("name", "code"),
    [
        ("ipc", "IPC"),
        ("I.P.C.", "IPC"),
        ("Indian Penal Code", "IPC"),
        ("Penal Code", "IPC"),
        ("CRPC", "CrPC"),
        ("Cr.P.C.", "CrPC"),
        ("Code of Criminal Procedure", "CrPC"),
        ("Criminal Procedure Code", "CrPC"),
        ("IEA", "IEA"),
        ("Evidence Act", "IEA"),
        ("Indian Evidence Act", "IEA"),
        ("BNS", "BNS"),
        ("Bharatiya Nyaya Sanhita", "BNS"),
        ("BNSS", "BNSS"),
        ("Bharatiya Nagarik Suraksha Sanhita", "BNSS"),
        ("BSA", "BSA"),
        ("Bharatiya Sakshya Adhiniyam", "BSA"),
        ("Article", "Constitution"),
        ("Art.", "Constitution"),
        ("constitution", "Constitution"),
        ("Limitation Act", None),
        ("", None),
    ],
)
def test_normalize_law(name, code):
    assert normalize_law(name) == code


def test_laws_normalize_to_themselves():
    assert LAWS == ["IPC", "CrPC", "IEA", "BNS", "BNSS", "BSA", "Constitution"]
    assert [normalize_law(law) for law in LAWS] == LAWS


@pytest.mark.parametrize(
    ("sid", "expected"),
    [
        ("BNS-103(1)", "BNS-103"),
        ("IPC-302", "IPC-302"),
        ("Constitution-19(1)", "Constitution-19"),
        ("Constitution-Schedule_7", "Constitution-Schedule_7"),
    ],
)
def test_base_id(sid, expected):
    assert base_id(sid) == expected


@pytest.mark.parametrize(
    ("sid", "expected"),
    [
        ("BNS-103(1)", "BNS 103(1)"),
        ("IPC-498A", "IPC 498A"),
        ("Constitution-21", "Article 21"),
        ("Constitution-Schedule_7", "Schedule 7"),
    ],
)
def test_display(sid, expected):
    assert display(sid) == expected
