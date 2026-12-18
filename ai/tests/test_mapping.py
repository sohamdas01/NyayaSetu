import pytest

from nyaya_ai import config, mapping

LOOKUP = """ipc_section,bns_section,subject,change_type
10,2(19),Man and woman,modified
10,2(35),Man and woman,modified
124A,DELETED,Sedition,deleted_in_bns
302,103(1),Punishment for murder,no_change
415,318(1),Cheating,modified
420,318(4),Cheating,modified
121,147,Waging war,modified
188,223(a),Disobedience,modified
463,189(8)/(9),Odd cell,modified
464,"309(1),(2), (3)",Odd cell,modified
6,5(Explanation),Odd cell,modified
"""
REVERSE = """bns_section,bns_base,subject,ipc_sections,change_type,change_summary,source
2(19),2,Man,10,modified,,
2(35),2,Woman,10,modified,,
,,Sedition,124A,deleted_in_bns,,
103(1),103,Punishment for murder,302,no_change,,
103(2),103,Murder by a group,,new_in_bns,,
318(1),318,Cheating,415,modified,,
318(4),318,Cheating,420,modified,,
61(2),61,Conspiracy,120A;120B,modified,,
"""


@pytest.fixture
def sample_maps(tmp_path):
    (tmp_path / mapping.LOOKUP_FILE).write_text(LOOKUP, encoding="utf-8")
    (tmp_path / mapping.REVERSE_FILE).write_text(REVERSE, encoding="utf-8")
    mapping.load(tmp_path)
    yield
    mapping._maps = None  # the next test reads the real files again


@pytest.mark.parametrize(
    ("sid", "expected"),
    [
        ("IPC-302", ["BNS-103(1)"]),
        ("ipc 302", ["BNS-103(1)"]),
        ("IPC-10", ["BNS-2(19)", "BNS-2(35)"]),
        ("IPC-124A", []),
        ("IPC-999", []),
        ("BNS-103", []),  # wrong direction
        ("not an id", []),
        ("IPC-188", ["BNS-223"]),
        ("IPC-463", ["BNS-189(8)", "BNS-189(9)"]),
        ("IPC-464", ["BNS-309(1)", "BNS-309(2)", "BNS-309(3)"]),
        ("IPC-6", ["BNS-5"]),
    ],
)
def test_ipc_to_bns_sample(sample_maps, sid, expected):
    assert mapping.ipc_to_bns(sid) == expected


@pytest.mark.parametrize(
    ("sid", "expected"),
    [
        ("BNS-318(4)", ["IPC-420"]),
        ("BNS-318", ["IPC-415", "IPC-420"]),  # base: every subsection
        ("BNS-103(1)", ["IPC-302"]),
        ("BNS-103(2)", []),  # new in BNS
        ("BNS-103", ["IPC-302"]),
        ("BNS-318(9)", ["IPC-415", "IPC-420"]),  # unlisted subsection: base
        ("BNS-61(2)", ["IPC-120A", "IPC-120B"]),
        ("IPC-302", []),
    ],
)
def test_bns_to_ipc_sample(sample_maps, sid, expected):
    assert mapping.bns_to_ipc(sid) == expected


def test_equivalents_sample(sample_maps):
    assert mapping.equivalents("IPC-302") == ["BNS-103(1)"]
    assert mapping.equivalents("BNS-318(4)") == ["IPC-420"]
    assert mapping.equivalents("Constitution-21") == []


def test_missing_files_say_where_to_get_them(tmp_path):
    with pytest.raises(FileNotFoundError, match="team data folder"):
        mapping.load(tmp_path)
    mapping._maps = None


# The real files in data/mapping/ (git-ignored, from the team Drive).
needs_data = pytest.mark.skipif(
    not (config.DATA_DIR / "mapping" / mapping.LOOKUP_FILE).exists(),
    reason="data/mapping/ not downloaded",
)


@needs_data
@pytest.mark.parametrize(
    ("sid", "expected"),
    [
        ("IPC-302", ["BNS-103(1)"]),
        ("IPC-420", ["BNS-318(4)"]),
        ("IPC-10", ["BNS-2(19)", "BNS-2(35)"]),
        ("IPC-124A", []),
    ],
)
def test_ipc_to_bns_real(sid, expected):
    assert mapping.ipc_to_bns(sid) == expected


@needs_data
def test_bns_to_ipc_real():
    assert mapping.bns_to_ipc("BNS-318(4)") == ["IPC-420"]
    assert "IPC-420" in mapping.bns_to_ipc("BNS-318")


@needs_data
def test_every_real_id_is_valid():
    mapping.load()
    maps = mapping._maps
    ids = [i for m in maps for key, values in m.items() for i in [key, *values]]
    assert ids
    assert all(mapping.normalize_section_id(i) == i for i in ids)
