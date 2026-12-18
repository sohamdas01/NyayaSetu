"""IPC <-> BNS maps, built from the CSV files in data/mapping/.

    ipc_to_bns("IPC-302")    -> ["BNS-103(1)"]
    ipc_to_bns("IPC-124A")   -> []                 (deleted in BNS)
    bns_to_ipc("BNS-318(4)") -> ["IPC-420"]
    bns_to_ipc("BNS-318")    -> ["IPC-415", "IPC-417", "IPC-418", "IPC-420"]  (all subsections)

A subsection the CSV does not list falls back to its base section. The files are read on first
use; call load() to read them from another folder.
"""

import csv
import re
from pathlib import Path
from typing import NamedTuple

from . import config
from .ids import base_id, normalize_section_id

LOOKUP_FILE = "ipc_to_bns_lookup.csv"  # ipc_section, bns_section, subject, change_type
REVERSE_FILE = "bns_ipc_mapping.csv"  # bns_section, bns_base, subject, ipc_sections, ...

_Map = dict[str, list[str]]


class _Maps(NamedTuple):
    ipc: _Map  # IPC ID -> BNS IDs
    ipc_by_base: _Map
    bns: _Map  # BNS ID -> IPC IDs
    bns_by_base: _Map


_maps: _Maps | None = None


def _bns_ids(cell: str) -> list[str]:
    """Turn a bns_section cell into IDs.

    "103(1)" -> ["BNS-103(1)"]; "189(8)/(9)" and "309(1),(2), (3)" -> one ID per subsection;
    clauses are dropped like in ids.py: "326(a)" -> ["BNS-326"], "137(1)(a)" -> ["BNS-137(1)"];
    "5(Explanation)" -> ["BNS-5"]; "DELETED" or "" -> [].
    """
    m = re.fullmatch(r"\s*(\d{1,3}[A-Z]{0,2})(.*)", cell)
    if m is None:
        return []
    number, rest = m.groups()
    ids = []
    for part in re.split(r"[,/]", rest):
        sub = re.search(r"\((\d+)\)", part)
        ids.append(f"BNS-{number}({sub[1]})" if sub else f"BNS-{number}")
    return list(dict.fromkeys(ids))


def _ipc_ids(cell: str) -> list[str]:
    """ "29;29A" -> ["IPC-29", "IPC-29A"]; "" -> []."""
    return list(dict.fromkeys(f"IPC-{n.strip()}" for n in cell.split(";") if n.strip()))


def _add(exact: _Map, by_base: _Map, keys: list[str], values: list[str]) -> None:
    for key in keys:
        for index in (exact.setdefault(key, []), by_base.setdefault(base_id(key), [])):
            index.extend(v for v in values if v not in index)


def _read(path: Path) -> list[dict[str, str]]:
    if not path.exists():
        raise FileNotFoundError(
            f"{path} not found. Download the team data folder into data/ (see the root README)."
        )
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def load(mapping_dir: Path | None = None) -> None:
    """Read both CSV files (default: DATA_DIR/mapping)."""
    global _maps
    folder = Path(mapping_dir) if mapping_dir else config.DATA_DIR / "mapping"
    maps = _Maps({}, {}, {}, {})
    for row in _read(folder / LOOKUP_FILE):
        _add(maps.ipc, maps.ipc_by_base, _ipc_ids(row["ipc_section"]), _bns_ids(row["bns_section"]))
    for row in _read(folder / REVERSE_FILE):
        _add(
            maps.bns, maps.bns_by_base, _bns_ids(row["bns_section"]), _ipc_ids(row["ipc_sections"])
        )
    _maps = maps


def _lookup(sid: str, law: str, exact: _Map, by_base: _Map) -> list[str]:
    sid = normalize_section_id(sid) or ""
    if not sid.startswith(f"{law}-"):
        return []
    if sid != base_id(sid) and sid in exact:
        return list(exact[sid])
    return list(by_base.get(base_id(sid), []))


def _loaded() -> _Maps:
    if _maps is None:
        load()
    assert _maps is not None
    return _maps


def ipc_to_bns(sid: str) -> list[str]:
    """BNS IDs that replace an IPC section; [] if it was deleted or is unknown."""
    maps = _loaded()
    return _lookup(sid, "IPC", maps.ipc, maps.ipc_by_base)


def bns_to_ipc(sid: str) -> list[str]:
    """IPC IDs that a BNS section replaces; [] if it is new in BNS or unknown."""
    maps = _loaded()
    return _lookup(sid, "BNS", maps.bns, maps.bns_by_base)


def equivalents(sid: str) -> list[str]:
    """The other law's IDs for an IPC or BNS ID; [] for every other law."""
    return ipc_to_bns(sid) + bns_to_ipc(sid)
