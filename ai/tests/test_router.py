import pytest

from nyaya_ai.router import route


@pytest.mark.parametrize(
    ("query", "expected"),
    [
        ("What is IPC 420?", "lookup"),
        ("Article 21", "lookup"),
        ("Difference between IPC 302 and BNS 103", "lookup"),
        ("Supreme Court judgments under CrPC 41 / BNSS 35", "research"),
        ("Accused stabbed the victim after a land dispute", "research"),
        ("cases citing IPC 302", "research"),
        ("PRECEDENTS on IPC 302", "research"),
        ("IPC 302, 304 and 307", "research"),  # three sections
        ("IPC 420 a b c d e f g h i j", "lookup"),  # 12 words
        ("IPC 420 a b c d e f g h i j k", "research"),  # 13 words
    ],
)
def test_route(query, expected):
    assert route(query) == expected
