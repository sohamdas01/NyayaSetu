# NyayaSetu API Contract (v1)

**This file is the single source of truth.** The frontend, backend and AI module all build against it.
Every response below also exists as a file in `contracts/mocks/`.
To change anything, follow the contract change process in `00_GENERAL_PLAYBOOK.md` §13.

- Base URL: `VITE_API_URL` (local `http://localhost:8000`)
- All paths start with `/api`
- JSON keys are `snake_case`; dates `YYYY-MM-DD`; timestamps ISO 8601 UTC; scores 0–1; missing = `null`
- Section IDs: `<LAW>-<number>` with law codes `IPC`, `CrPC`, `IEA`, `BNS`, `BNSS`, `BSA`, `Constitution`.
  A subsection form like `BNS-103(1)` is allowed; its base (`BNS-103`) must exist in `all_sections.jsonl`.
- Case IDs: `SC-<year>-<n>`

---

## Endpoint list

| # | Method | Path | Mock file |
|---|---|---|---|
| 1 | POST | `/api/query` | `query_research.json`, `query_lookup.json` |
| 2 | POST | `/api/upload` | `upload.json` |
| 3 | POST | `/api/transcribe` | `transcribe.json` |
| 4 | GET | `/api/sections/{section_id}` | `section.json` |
| 4b | GET | `/api/sections/search?q=&law=` | `sections_search.json` |
| 5 | GET | `/api/cases/{case_id}` | `case.json` |
| 6 | GET | `/api/stats` | `stats.json` |
| 7 | GET | `/api/history` | `history.json` |
| 7b | GET | `/api/history/{query_id}` | `query_research.json` (the saved response) |
| 7c | DELETE | `/api/history/{query_id}` | `204 No Content` |
| 8 | GET | `/api/health` | `health.json` |
| — | any error | — | `error.json` |

---

## 1. POST /api/query

### Request

```json
{ "query": "Accused attacked the victim with a knife after a land dispute; victim died in hospital.", "top_k_cases": 5 }
```

| Field | Type | Rules |
|---|---|---|
| `query` | string | required, 10–5,000 characters after trimming |
| `top_k_cases` | integer | optional, 1–10, default 5 |

### Response 200 (research route)

```json
{
  "query_id": "q_8f3a21",
  "route": "research",
  "answer": "These facts most likely attract murder under BNS 103(1), formerly IPC 302 [S1]. In a similar land-dispute stabbing, the Supreme Court upheld the murder conviction [C1].",
  "citations": [
    { "ref": "S1", "type": "section", "id": "BNS-103(1)", "title": "Punishment for murder", "verified": true },
    { "ref": "C1", "type": "case", "id": "SC-2024-1532", "title": "State of X v. Y", "verified": true }
  ],
  "similar_cases": [
    {
      "case_id": "SC-2024-1532",
      "title": "State of X v. Y",
      "year": 2024,
      "date": "2024-03-14",
      "outcome": "Appeal dismissed",
      "score": 0.83,
      "snippet": "The appellant inflicted a knife injury on the deceased over a boundary dispute...",
      "sections": ["IPC-302", "IPC-34", "BNS-103(1)", "BNS-3(5)"]
    }
  ],
  "possible_sections": [
    { "ipc": "IPC-302", "bns": "BNS-103(1)", "title": "Punishment for murder", "score": 0.91, "above_threshold": true, "note": null },
    { "ipc": "IPC-34", "bns": "BNS-3(5)", "title": "Acts done by several persons in furtherance of common intention", "score": 0.42, "above_threshold": false, "note": null }
  ],
  "related_sections": [
    { "section_id": "BNS-103", "title": "Punishment for murder", "score": 0.78 }
  ],
  "warnings": [],
  "data_as_of": "2025-12-31",
  "latency_ms": 4200
}
```

| Field | Meaning |
|---|---|
| `route` | `"research"` or `"lookup"` |
| `answer` | Plain text with markers `[S1]`, `[C1]`. May be `null` if the LLM failed (then `warnings` says so) |
| `citations[]` | One entry per marker used in `answer`. `type` = `"section"` or `"case"`. `verified: false` = could not be confirmed |
| `similar_cases[]` | Top-k judgments from hybrid search; `sections` includes both IPC and BNS IDs |
| `possible_sections[]` | From the section predictor, highest score first. `bns` may be `null`, with `note` = `"May be another Act's section"` or `"Deleted in BNS"` |
| `related_sections[]` | Law sections found by statute search (any law) |
| `warnings[]` | Human-readable strings, e.g. `"1 citation could not be verified and was removed."` |
| `data_as_of` | Decision date of the newest indexed judgment |
| `latency_ms` | Server time for the whole request |

### Response 200 (lookup route)

For short questions like "What is IPC 420?" or "Article 21":

```json
{
  "query_id": "q_51c0d9",
  "route": "lookup",
  "answer": "IPC 420 (Cheating and dishonestly inducing delivery of property) corresponds to BNS 318(4) [S1].",
  "citations": [ { "ref": "S1", "type": "section", "id": "BNS-318(4)", "title": "Cheating", "verified": true } ],
  "similar_cases": [],
  "possible_sections": [],
  "related_sections": [
    { "section_id": "IPC-420", "title": "Cheating and dishonestly inducing delivery of property", "score": 1.0 },
    { "section_id": "BNS-318", "title": "Cheating", "score": 1.0 }
  ],
  "warnings": [],
  "data_as_of": "2025-12-31",
  "latency_ms": 120
}
```

---

## 2. POST /api/upload

Request: `multipart/form-data`, field `file`. Accepts `.pdf`, `.docx`, `.txt`, max 10 MB.

```json
{ "filename": "fir_copy.pdf", "file_type": "pdf", "pages": 12, "text": "...extracted text...", "char_count": 18430, "truncated": false }
```

- `pages` is `null` for DOCX and TXT.
- Text is cut at 20,000 characters, with `truncated: true`.
- Errors: `UNSUPPORTED_TYPE` (415), `FILE_TOO_LARGE` (413), `INVALID_INPUT` (400) if no text could be extracted (e.g. a scanned PDF).

---

## 3. POST /api/transcribe

Request: `multipart/form-data`, field `audio`. Accepts `.webm`, `.wav`, `.mp3`, `.m4a`, `.ogg`; max 10 MB and 120 seconds.

```json
{ "text": "My client was arrested for cheating in a property sale and the police have filed a chargesheet.", "duration_sec": 34.2, "language": "en" }
```

Errors: `UNSUPPORTED_TYPE`, `FILE_TOO_LARGE`, `INVALID_INPUT` (longer than 120 s or no speech found).

---

## 4. GET /api/sections/{section_id}

`section_id` is case-insensitive and normalised by the server: `ipc-302`, `IPC 302` and `IPC-302` all work. A subsection ID returns its base section.

```json
{
  "section_id": "IPC-302",
  "law": "IPC",
  "law_name": "Indian Penal Code, 1860",
  "number": "302",
  "title": "Punishment for murder",
  "text": "Whoever commits murder shall be punished with death, or imprisonment for life, and shall also be liable to fine.",
  "status": "repealed (replaced by BNS from 1 July 2024)",
  "in_force": false,
  "equivalents": [
    { "section_id": "BNS-103(1)", "title": "Punishment for murder", "change_type": "no_change", "note": "Same offence; renumbered" }
  ]
}
```

- `in_force` is `true` for `new` and `in force` statuses.
- `equivalents` is empty for laws with no mapping (e.g. Constitution).
- For an IPC section deleted in BNS: `equivalents` = `[{"section_id": null, "title": null, "change_type": "deleted_in_bns", "note": "No direct BNS equivalent"}]`.
- Unknown ID: `NOT_FOUND` (404).

## 4b. GET /api/sections/search

Query parameters: `q` (required, 1–100 chars), `law` (optional, one law code), `limit` (optional, default 20, max 50).

```json
{
  "results": [
    { "section_id": "BNS-103", "law": "BNS", "number": "103", "title": "Punishment for murder", "in_force": true },
    { "section_id": "IPC-302", "law": "IPC", "number": "302", "title": "Punishment for murder", "in_force": false }
  ]
}
```

Matching: exact number first (e.g. `q=302`), then title words, case-insensitive.

---

## 5. GET /api/cases/{case_id}

```json
{
  "case_id": "SC-2024-1532",
  "source_id": "<dataset's own id>",
  "title": "State of X v. Y",
  "date": "2024-03-14",
  "year": 2024,
  "bench": ["Justice A", "Justice B"],
  "outcome": "Appeal dismissed",
  "sections": ["IPC-302", "IPC-34", "BNS-103(1)", "BNS-3(5)"],
  "paragraphs": [
    { "no": 1, "text": "The appellant was convicted under Section 302 IPC..." },
    { "no": 2, "text": "..." }
  ],
  "source_url": null
}
```

- `bench` may be an empty list if the metadata lacks it.
- `outcome` is one of `"Appeal allowed"`, `"Appeal dismissed"`, `"Partly allowed"`, `"Disposed of"`, `"Unknown"`.
- `source_url` is a link to the official PDF if the metadata has one, else `null`.
- The frontend can highlight a paragraph by passing `?highlight=<text snippet>` in its own URL; the API does not need it.

---

## 6. GET /api/stats

Query parameters (all optional): `section` (section ID), `year_from`, `year_to`, `outcome`, `group_by` = `year` (default) | `outcome` | `section`, `limit` (for `section`, default 10).

```json
{
  "filters": { "section": "IPC-302", "year_from": 2023, "year_to": 2025, "outcome": null },
  "group_by": "year",
  "rows": [
    { "label": "2023", "count": 41 },
    { "label": "2024", "count": 57 },
    { "label": "2025", "count": 38 }
  ],
  "total": 136
}
```

- `total` = number of distinct judgments matching the filters (not the sum of rows when `group_by=section`, because one judgment cites many sections).
- A `section` filter matches the section **and its mapped equivalents** (IPC-302 also counts BNS-103(1)).

---

## 7. History

`GET /api/history?limit=50`:

```json
{ "items": [ { "query_id": "q_8f3a21", "query": "Accused attacked the victim with a knife...", "route": "research", "created_at": "2026-12-12T10:42:00Z" } ] }
```

`GET /api/history/{query_id}` returns the saved `/api/query` response (same shape). `DELETE /api/history/{query_id}` returns `204`.

---

## 8. GET /api/health

```json
{ "status": "ok", "models_loaded": true, "mock_ai": false, "data_as_of": "2025-12-31", "judgments_indexed": 2533, "sections_loaded": 2721, "version": "1.0.0" }
```

---

## Errors (every endpoint)

```json
{ "error": { "code": "FILE_TOO_LARGE", "message": "Files must be 10 MB or smaller." } }
```

| Code | HTTP | When |
|---|---|---|
| `INVALID_INPUT` | 400 | Validation failed (message says which field) |
| `NOT_FOUND` | 404 | Unknown section, case or query ID |
| `FILE_TOO_LARGE` | 413 | Upload or audio over the limit |
| `UNSUPPORTED_TYPE` | 415 | Wrong file type |
| `RATE_LIMITED` | 429 | More than 10 requests per minute to `/api/query` or `/api/transcribe` |
| `AI_TIMEOUT` | 504 | AI took longer than 25 s |
| `INTERNAL` | 500 | Anything else (message is generic; details only in server logs) |

---

## AI module interface (AI → backend)

The backend imports only these from `nyaya_ai`:

```python
def load_models() -> None:
    """Load every model and data file once. Called in the FastAPI lifespan."""

def answer_query(query: str, top_k_cases: int = 5) -> dict:
    """Return the /api/query response WITHOUT query_id and latency_ms.
    Raises TimeoutError if the LLM times out (backend maps to AI_TIMEOUT)."""

def predict_sections(text: str, top_n: int = 5) -> list[dict]:
    """Items shaped like possible_sections."""

def search_cases(text: str, k: int = 5) -> list[dict]:
    """Items shaped like similar_cases."""
```

Also exported for the backend's own use (no model needed):

```python
from nyaya_ai.ids import normalize_section_id, find_section_ids, base_id
# normalize_section_id("Section 302 IPC") -> "IPC-302"
# find_section_ids("convicted u/s 302 and 34 IPC") -> ["IPC-302", "IPC-34"]
# base_id("BNS-103(1)") -> "BNS-103"
```
