# NyayaSetu – Backend Playbook (backend member)

> Read `00_GENERAL_PLAYBOOK.md` and `contracts/api_contract.md` first.
> You own `backend/`: the FastAPI server, every endpoint, the non-AI features (upload, voice, sections, statistics, history), the bridge to `nyaya_ai`, and deployment.

---

## Contents

- Context (paste this into your coding agent)
- What you deliver
- Setup
- B1. Skeleton with mock responses, deployed
- B2. Sections and IPC↔BNS lookup
- B3. File upload
- B4. Voice transcription
- B5. DuckDB statistics and case details
- B6. Query history
- B7. Connect the real AI
- B8. Hardening and tests
- B9. Final deployment
- B10. Week 3: support, measurements, update job
- Appendix A: core code skeletons
- Appendix B: DuckDB schema and queries
- Appendix C: Dockerfile and Space settings
- Appendix D: troubleshooting

---

## Context (paste this into your coding agent)

```text
Project: NyayaSetu, an Indian legal research assistant (final-year B.Tech project).
I own backend/: a FastAPI (Python 3.11, Pydantic v2) server. Every endpoint, request and
response is defined in contracts/api_contract.md and must match it exactly (snake_case keys,
the error shape {"error": {"code", "message"}} with the listed codes and HTTP statuses).
Mock responses are in contracts/mocks/. The AI lives in ../ai as the package nyaya_ai; I may
import only load_models, answer_query, predict_sections, search_cases and nyaya_ai.ids helpers.
Data folder (never committed): DATA_DIR with sections/all_sections.jsonl (2,721 sections, ids
like IPC-302, BNS-103, CrPC-438, IEA-65, Constitution-21), mapping/ipc_to_bns_lookup.csv,
mapping/bns_ipc_mapping.csv, chunks.jsonl, judgments/paragraphs.jsonl, stats.duckdb.
Config only from environment variables via pydantic-settings. Deployed on Hugging Face Spaces
(Docker, port 7860, 2 vCPU, 16 GB RAM). Tests with pytest + FastAPI TestClient. No secrets in code.
Never change contracts/ or ../ai or ../frontend.
```

---

## What you deliver

| Deliverable | Used by | By |
|---|---|---|
| Deployed API returning mocks for every endpoint | Frontend | Day 2 |
| Real sections + IPC↔BNS endpoints | Frontend B (converter) | Day 2–3 |
| Real upload + transcribe | Frontend A | Day 4 |
| Real stats + case detail | Frontend B | Day 5 |
| Real history | Frontend B | Day 5 |
| Real `/api/query` through `nyaya_ai` | Frontend A | Day 8 |
| Hardened, tested, deployed final API | Everyone | Day 10 |

---

## Setup

```bash
cd nyayasetu/backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pip install -e ../ai                      # works with the fake AI from day 2
cp ../.env.example ../.env               # fill values
uvicorn app.main:app --reload --port 8000
# open http://localhost:8000/docs
pytest -q
```

`requirements.txt`:

```text
fastapi>=0.115
uvicorn[standard]
pydantic>=2
pydantic-settings
python-multipart
pymupdf
python-docx
faster-whisper
duckdb
sqlalchemy>=2
psycopg[binary]
slowapi
huggingface_hub
pandas
pyarrow
httpx
pytest
```

Folder layout:

```text
backend/
├── app/
│   ├── main.py            # app, lifespan, CORS, error handlers, routers
│   ├── config.py          # Settings (pydantic-settings)
│   ├── schemas.py         # Pydantic models = the contract
│   ├── errors.py          # ApiError + handlers
│   ├── deps.py            # shared singletons (sections store, duckdb path, db session)
│   ├── routers/
│   │   ├── query.py  upload.py  transcribe.py  sections.py
│   │   ├── cases.py  stats.py   history.py     health.py
│   └── services/
│       ├── mocks.py       # loads contracts/mocks
│       ├── parsing.py     # PDF/DOCX/TXT
│       ├── whisper.py     # faster-whisper
│       ├── sections.py    # all_sections + mapping in memory
│       ├── duck.py        # DuckDB queries
│       ├── history.py     # SQLAlchemy history table
│       ├── ai_adapter.py  # mock or nyaya_ai
│       └── data_sync.py   # download data from the private HF dataset at start-up
├── scripts/
│   └── build_duckdb.py
├── tests/
├── Dockerfile
├── README.md              # also the Hugging Face Space card (Appendix C)
└── requirements.txt
```

---

## B1. Skeleton with mock responses, deployed (days 1–2)

**Goal:** a live URL that returns every contract response, so both frontend members work against a real server from day 2.

**How:**

1. `schemas.py`: one Pydantic model per request and response in the contract, field names copied exactly. Use `Literal` for fixed values (`route`, `type`, error codes) and `Optional[...] = None` for nullable fields.
2. `services/mocks.py`: loads `contracts/mocks/*.json` once. Copy `contracts/` into the Docker image.
3. Each router returns its mock, validated through its response model (`response_model=...`). This proves the mocks match the schemas.
4. `errors.py`: `ApiError(code, message, status)` + handlers for `ApiError`, `RequestValidationError` (→ `INVALID_INPUT` 400 with the first error's field in the message) and any `Exception` (→ `INTERNAL` 500, details only in logs). See Appendix A.
5. CORS from `CORS_ORIGINS` (comma-separated).
6. Request logging middleware: method, path, status, duration ms.
7. Dockerfile + Space README (Appendix C). Create the Space `sohamdas01/nyayasetu-api` (or under the team account) and push.

**Agent prompt:**

```text
Create the FastAPI app in backend/ exactly per the pasted folder layout and API contract.
schemas.py: Pydantic v2 models for every request and response in the contract (exact field
names, Literal types for route/type/error codes, Optional for nullable fields). services/mocks.py
loads contracts/mocks/*.json once. Routers under /api: query (POST), upload (POST multipart file),
transcribe (POST multipart audio), sections (GET /sections/search and /sections/{section_id};
declare search before the path param), cases, stats, history (GET list, GET one, DELETE ->
204), health; each returns its mock validated by response_model. errors.py: ApiError exception
and handlers producing {"error":{"code","message"}} with the contract's status codes, mapping
RequestValidationError to INVALID_INPUT and unhandled exceptions to INTERNAL (log the stack trace).
config.py uses pydantic-settings for the env vars in the pasted list. main.py: lifespan (empty for
now), CORS from CORS_ORIGINS, timing log middleware. Add tests that call every endpoint and
compare top-level keys with the mock files. Add the Dockerfile and README from Appendix C.
```

**Done when:** `https://<space>.hf.space/docs` lists every endpoint; Frontend A can call `/api/health` from the browser (CORS works); all tests pass.

---

## B2. Sections and IPC↔BNS lookup (day 2)

**Goal:** the first real feature, the base of the USP converter page (F6, F7).

**How:**

1. At start-up `services/sections.py` loads:
   - `all_sections.jsonl` → `dict[id] = record`. Clean footnote markers (`\d+\*\[`, stray `]`) in `text`.
   - `ipc_to_bns_lookup.csv` → `ipc_to_bns[ipc_number] = [ (bns_section, subject, change_type), ... ]` (several rows per IPC are possible; `DELETED` means no equivalent).
   - `bns_ipc_mapping.csv` → `bns_to_ipc[bns_section] = [ipc numbers...]` (split `ipc_sections` on `,` / `;` / `and`; check the file's actual separators first). Also index by `bns_base`.
2. `GET /api/sections/{section_id}`:
   - Normalise with `nyaya_ai.ids.normalize_section_id` (accepts `ipc-302`, `IPC 302`, `IPC302`, `BNS-103(1)`).
   - Look up `base_id(...)` in the dict; 404 if missing.
   - `in_force` = status is `new` or `in force`.
   - `equivalents`:
     - for an IPC section: one entry per BNS row (`BNS-<bns_section>`), with `change_type` and a short `note` (`no_change` → "Same offence; renumbered", `modified` → "Modified in BNS", deleted → "No direct BNS equivalent").
     - for a BNS section: the IPC sections from `bns_to_ipc` (for the base number and all its subsections).
     - CrPC↔BNSS and IEA↔BSA: only if those mappings exist; else empty.
     - Constitution: empty.
3. `GET /api/sections/search?q=&law=&limit=`:
   - If `q` looks like a number (`302`, `498A`, `103(1)`), return exact number matches across laws first (filtered by `law` if given).
   - Then title matches: every word of `q` appears in the title (case-insensitive), ranked by in-force first, then law order BNS, BNSS, BSA, Constitution, IPC, CrPC, IEA.
   - Max `limit` (default 20, max 50).

**Done when:**

- `IPC-302` → equivalents `BNS-103(1)`; `BNS-103` → equivalent `IPC-302`; `IPC-124A` → deleted note; `Constitution-21` works.
- `q=murder` returns BNS 101/103 and IPC 300/302 near the top; `q=302&law=IPC` returns IPC 302 first.
- Tests cover all of the above.

---

## B3. File upload (day 3)

**Goal:** F2. Users drop a PDF, DOCX or TXT and get editable text.

**How:**

- Accept `UploadFile` field `file`. Check the extension **and** the first bytes (`%PDF` for PDF; `PK` for DOCX).
- Reject over 10 MB → `FILE_TOO_LARGE`; other types → `UNSUPPORTED_TYPE`.
- Read into memory (`await file.read()`); never write to disk.
- PDF: `fitz.open(stream=data, filetype="pdf")`, join `page.get_text()`; `pages` = page count.
- DOCX: `docx.Document(io.BytesIO(data))`, join paragraph texts.
- TXT: decode UTF-8, fallback latin-1.
- Clean: collapse whitespace, remove repeated header/footer lines (same simple rule as AI A3).
- If fewer than 50 characters were extracted → `INVALID_INPUT` "No text found. Scanned PDFs are not supported."
- Cut at 20,000 characters; set `truncated`, `char_count` (before cutting).
- Run the parsing in `run_in_threadpool`.

**Done when:** a 20-page judgment PDF returns text in under 5 s; a JPG returns 415; an 11 MB file returns 413; a scanned PDF returns the clear 400 message.

---

## B4. Voice transcription (days 3–4)

**Goal:** F3. Browser recordings become English text.

**How:**

```python
from faster_whisper import WhisperModel
model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=2)   # load once in lifespan

segments, info = model.transcribe(tmp_path, language="en", beam_size=1, vad_filter=True)
if info.duration > 120: raise ApiError("INVALID_INPUT", "Recordings must be 2 minutes or shorter.", 400)
text = " ".join(s.text.strip() for s in segments)
```

- Accept `.webm`, `.wav`, `.mp3`, `.m4a`, `.ogg`, max 10 MB.
- faster-whisper decodes with PyAV; write the bytes to a `tempfile.NamedTemporaryFile(suffix=ext, delete=True)` only for the duration of the call, then it is deleted.
- Check `info.duration` before joining segments (segments are a lazy generator).
- Empty text → `INVALID_INPUT` "No speech was detected."
- Run in `run_in_threadpool`. Allow only 1 transcription at a time (an `asyncio.Semaphore(1)`) to protect CPU.

**Agent prompt (B3 + B4):**

```text
Implement backend/app/services/parsing.py, services/whisper.py and the /api/upload and
/api/transcribe routers per the pasted playbook B3 and B4 and the API contract. Upload: field
'file'; pdf/docx/txt only (check extension and magic bytes); max 10 MB; in-memory parsing with
PyMuPDF and python-docx; whitespace and header/footer cleanup; < 50 chars -> INVALID_INPUT
'No text found. Scanned PDFs are not supported.'; truncate to 20,000 chars with char_count and
truncated; pages for PDF else null. Transcribe: field 'audio'; webm/wav/mp3/m4a/ogg; max 10 MB;
faster-whisper 'small' cpu int8 loaded once in the FastAPI lifespan; language 'en', beam_size 1,
vad_filter; reject duration > 120 s; empty text -> INVALID_INPUT 'No speech was detected.';
temp file deleted after use; asyncio.Semaphore(1); CPU work via run_in_threadpool. Tests with
tiny sample files in tests/fixtures (generate them in the test setup).
```

**Done when:** a 30-second `.webm` recorded in Chrome transcribes correctly in under 15 s on the Space.

---

## B5. DuckDB statistics and case details (days 4–5)

**Goal:** F9 and F10.

**Inputs:** `data/chunks.jsonl` and `data/judgments/paragraphs.jsonl` from the AI member (day 3), plus the metadata parquet for `bench` and `source_url` if available.

**How:** `scripts/build_duckdb.py` creates `data/stats.duckdb` (schema in Appendix B). Then:

- `services/duck.py` opens the file **read-only** per request (`duckdb.connect(path, read_only=True)`), which is safe with many threads.
- `/api/stats`:
  - Build the filter list in Python, then pass values as parameters (`?`). Never paste user input into SQL.
  - `section` filter: expand with `nyaya_ai.mapping` to all equivalent base IDs, and match `case_sections.base_id IN (...)`.
  - `group_by=year`: rows sorted by year; `outcome`: sorted by count desc; `section`: top `limit` cited base IDs (only `cited = true` rows, so a judgment is not counted under both IPC and BNS).
  - `total` = `COUNT(DISTINCT case_id)` with the same filters.
- `/api/cases/{case_id}`: one row from `cases`, its cited sections (both forms) from `case_sections`, its paragraphs in order. 404 if unknown.

**Agent prompt:**

```text
Write backend/scripts/build_duckdb.py and backend/app/services/duck.py plus the /api/stats and
/api/cases/{case_id} routers per the pasted playbook B5, Appendix B schema and the API contract.
The build script reads data/chunks.jsonl (one row per chunk; take case-level fields from the
first chunk of each case_id), data/judgments/paragraphs.jsonl and optional metadata parquet; it
supports --append to add only new case_ids. Queries are parameterised only. stats supports
section (expanded to equivalent base ids via nyaya_ai.mapping), year_from, year_to, outcome,
group_by year|outcome|section, limit; total = COUNT(DISTINCT case_id). Open DuckDB read_only per
request. Tests use a tiny DuckDB built from 5 fake cases in a pytest fixture.
```

**Done when:** totals equal direct SQL checks; every `case_id` returned by `/api/query` opens; filter queries run in under 200 ms.

---

## B6. Query history (day 5)

**Goal:** F11. History survives restarts.

**Why not plain SQLite in production:** a free Hugging Face Space has a temporary disk, so a SQLite file is wiped when the Space restarts or rebuilds. Use SQLAlchemy with `DATABASE_URL`:

- Local: `DATABASE_URL=sqlite:///./nyaya.db`
- Deployed: a free Postgres (for example Neon or Supabase free tier): `DATABASE_URL=postgresql+psycopg://...`

Same code for both.

**Table `queries`:**

| Column | Type |
|---|---|
| `query_id` | string, primary key |
| `query` | text |
| `route` | string |
| `response_json` | text (the full `/api/query` response) |
| `created_at` | timestamp UTC, indexed |

**Endpoints:**

- `GET /api/history?limit=50` → newest first, without `response_json`.
- `GET /api/history/{query_id}` → the stored response (404 if missing).
- `DELETE /api/history/{query_id}` → 204 (404 if missing).

Only the query text and the response are stored, never files or audio. The app has no login, so history is shared by everyone using the deployment; say so on the history page (Frontend B).

**Done when:** a saved query is still listed after restarting the server (and after a Space restart in production).

---

## B7. Connect the real AI (week 2, days 6–8)

**Goal:** `/api/query` runs the real pipeline.

**How (`services/ai_adapter.py`):**

1. `USE_MOCK_AI=true` → return the research mock (or the lookup mock for lookup-looking queries) with a fresh `query_id`.
2. `USE_MOCK_AI=false` → `nyaya_ai.load_models()` in the lifespan at start-up; set `app.state.models_loaded = True` when done.
3. Per request:
   - Validate the query (10–5,000 characters after trim; `top_k_cases` 1–10).
   - Normalise for the cache key (lowercase, collapse spaces). Return a cached response (LRU, 100 entries) with a new `query_id` and `latency_ms`.
   - `await asyncio.wait_for(run_in_threadpool(nyaya_ai.answer_query, q, k), timeout=25)`; timeout → `AI_TIMEOUT` 504.
   - Add `query_id` (`"q_" + secrets.token_hex(3)`) and `latency_ms`.
   - Validate through the response model, save to history, return.
4. `/api/health` returns `models_loaded`, `mock_ai`, `data_as_of`, `judgments_indexed` (from DuckDB `COUNT(*)` on cases), `sections_loaded`.

**Agent prompt:**

```text
Implement backend/app/services/ai_adapter.py and the /api/query and /api/health routers per the
pasted playbook B7 and API contract. If settings.USE_MOCK_AI: return the research mock (lookup
mock when nyaya_ai.ids.find_section_ids finds 1-2 ids and the query has <= 12 words). Otherwise
call nyaya_ai.load_models() in the FastAPI lifespan (log the time taken) and per request run
nyaya_ai.answer_query via run_in_threadpool inside asyncio.wait_for(timeout=25) mapping timeouts
to AI_TIMEOUT 504. Validate input (10-5,000 chars, top_k_cases 1-10), LRU cache of 100 on the
normalised query, add query_id ('q_' + 6 hex) and latency_ms, validate with the response model,
save via services/history.py. health returns models_loaded, mock_ai, data_as_of,
judgments_indexed, sections_loaded, version. Tests mock nyaya_ai.answer_query.
```

**Done when:** in the day 8 integration session, the 10 demo golden questions return full responses from the deployed API in under 10 s each.

---

## B8. Hardening and tests (days 8–9)

- **Rate limit** with slowapi: 10/minute per IP on `/api/query` and `/api/transcribe` → `RATE_LIMITED` 429 in the contract's error shape.
- **Timeouts:** upload parsing 15 s; transcription 60 s.
- **Input checks:** every query parameter validated by Pydantic; unknown `law` → `INVALID_INPUT`.
- **Logging:** one line per request (method, path, status, ms) and per AI stage if `nyaya_ai` logs it. No user text in logs beyond the first 50 characters.
- **Tests:** at least one success and one error test per endpoint; a contract test that every response's keys equal the mock's keys. Aim for 30+ tests.
- **Security basics:** no stack traces in responses; CORS limited to the real frontend origins in production; file size checked before reading the whole body when possible (`Content-Length`).

**Done when:** `pytest` passes with 30+ tests; hammering `/api/query` 15 times in a minute returns 429 after 10.

---

## B9. Final deployment (days 9–10)

**Goal:** one Docker image running backend + AI on a Hugging Face Space, with data downloaded at start-up.

1. **Private data repo:** create a private Hugging Face dataset repo, e.g. `sohamdas01/nyayasetu-data`, and upload `sections/`, `mapping/`, `stats.duckdb`, `judgments/paragraphs.jsonl` (not needed at runtime if DuckDB has paragraphs) and `meta.json`. **Do not upload the IL-TUR or IL-PCSR data or the PDFs.**
2. **Start-up download** (`services/data_sync.py`): `snapshot_download(repo_id=DATA_REPO, repo_type="dataset", local_dir=DATA_DIR, token=HF_TOKEN)` before anything loads.
3. **Build context:** the Space repo needs `backend/`, `ai/` and `contracts/`. Use a small script `deploy_space.sh` that copies these three folders into a clean folder, adds the Dockerfile and README from Appendix C at its root, and pushes to the Space's git remote.
4. **Space secrets:** every variable from the general playbook §9 (`QDRANT_*`, `HF_TOKEN`, `LLM_*`, `EMBED_MODEL`, `LSI_MODEL`, `DATA_REPO`, `DATA_DIR=/data`, `DUCKDB_PATH=/data/stats.duckdb`, `DATABASE_URL`, `USE_MOCK_AI=false`, `CORS_ORIGINS`).
5. **Check:** `/api/health` → `models_loaded: true`. Note the cold-start time (target under 3 minutes). Tell Frontend A the final URL.

**Done when:** the Vercel frontend works end to end against the Space; a Space restart comes back healthy by itself.

---

## B10. Week 3: support, measurements, update job

- Fix bugs found by the frontend and the golden-set run.
- **Measure** for the report: median and p95 latency of `/api/query` (research and lookup), `/api/upload` (20-page PDF), `/api/transcribe` (30 s clip), `/api/stats`. Run each 20 times; put a table in the report.
- **Update job:** after the AI member runs `add_new_judgments.py`, run `build_duckdb.py --append`, upload the new `stats.duckdb` and `meta.json` to the data repo, and restart the Space. Write this as `docs/UPDATING_DATA.md`.
- Take screenshots of `/docs` for the report.

---

## Appendix A: core code skeletons

### `app/errors.py`

```python
from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
import logging

log = logging.getLogger("nyaya")

class ApiError(Exception):
    def __init__(self, code: str, message: str, status: int):
        self.code, self.message, self.status = code, message, status

def _body(code: str, message: str) -> dict:
    return {"error": {"code": code, "message": message}}

async def api_error_handler(_: Request, exc: ApiError):
    return JSONResponse(_body(exc.code, exc.message), status_code=exc.status)

async def validation_handler(_: Request, exc: RequestValidationError):
    first = exc.errors()[0]
    field = ".".join(str(p) for p in first.get("loc", [])[1:]) or "request"
    return JSONResponse(_body("INVALID_INPUT", f"{field}: {first.get('msg')}"), status_code=400)

async def unhandled_handler(_: Request, exc: Exception):
    log.exception("Unhandled error")
    return JSONResponse(_body("INTERNAL", "Something went wrong. Please try again."), status_code=500)
```

### `app/main.py`

```python
from contextlib import asynccontextmanager
import time, logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from .config import settings
from .errors import ApiError, api_error_handler, validation_handler, unhandled_handler
from .routers import query, upload, transcribe, sections, cases, stats, history, health
from .services import data_sync, sections as section_store, whisper, ai_adapter

@asynccontextmanager
async def lifespan(app: FastAPI):
    data_sync.ensure_data()            # download from the private HF dataset if missing
    section_store.load()
    whisper.load()
    ai_adapter.load(app)               # mock or real; sets app.state.models_loaded
    yield

app = FastAPI(title="NyayaSetu API", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["*"], allow_headers=["*"])
app.add_exception_handler(ApiError, api_error_handler)
app.add_exception_handler(RequestValidationError, validation_handler)
app.add_exception_handler(Exception, unhandled_handler)

@app.middleware("http")
async def timing(request: Request, call_next):
    t = time.perf_counter(); resp = await call_next(request)
    logging.getLogger("nyaya").info("%s %s %s %.0fms", request.method, request.url.path, resp.status_code, (time.perf_counter() - t) * 1000)
    return resp

for r in [query, upload, transcribe, sections, cases, stats, history, health]:
    app.include_router(r.router, prefix="/api")
```

### `app/config.py`

```python
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file="../.env", extra="ignore", populate_by_name=True)
    data_dir: str = "../data"
    data_repo: str | None = None
    duckdb_path: str = "../data/stats.duckdb"
    database_url: str = "sqlite:///./nyaya.db"
    use_mock_ai: bool = True
    cors_origins_raw: str = Field("http://localhost:5173", alias="CORS_ORIGINS")
    hf_token: str | None = None

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.cors_origins_raw.split(",") if o.strip()]

settings = Settings()
```

pydantic-settings matches the other fields to env vars case-insensitively (`DATA_DIR` → `data_dir`).

---

## Appendix B: DuckDB schema and queries

```sql
CREATE TABLE cases (
  case_id VARCHAR PRIMARY KEY, source_id VARCHAR, title VARCHAR, date DATE, year INTEGER,
  bench VARCHAR[], outcome VARCHAR, source_url VARCHAR
);
CREATE TABLE case_sections (
  case_id VARCHAR, section_id VARCHAR, base_id VARCHAR, cited BOOLEAN   -- cited=false: added by mapping
);
CREATE TABLE paragraphs (case_id VARCHAR, no INTEGER, text VARCHAR);
CREATE INDEX idx_cs_base ON case_sections(base_id);
```

Stats by year with filters:

```sql
-- parameters: $year_from, $year_to, $outcome (or NULL), $bases (list of base IDs, or NULL)
SELECT CAST(c.year AS VARCHAR) AS label, COUNT(DISTINCT c.case_id) AS count
FROM cases c
WHERE c.year BETWEEN $year_from AND $year_to
  AND ($outcome IS NULL OR c.outcome = $outcome)
  AND ($bases IS NULL OR c.case_id IN (
        SELECT case_id FROM case_sections WHERE list_contains($bases, base_id)))
GROUP BY c.year ORDER BY c.year;
```

Run it with named parameters: `con.execute(sql, {"year_from": 2023, "year_to": 2025, "outcome": None, "bases": ["IPC-302", "BNS-103"]})`.

Top cited sections:

```sql
SELECT cs.base_id AS label, COUNT(DISTINCT cs.case_id) AS count
FROM case_sections cs JOIN cases c USING (case_id)
WHERE cs.cited AND c.year BETWEEN $year_from AND $year_to
  AND ($outcome IS NULL OR c.outcome = $outcome)
GROUP BY cs.base_id ORDER BY count DESC LIMIT $limit;
```

Both queries were checked on a small fixture with `None` and list parameters. Keep a 5-case fixture in `tests/` so they stay checked.

---

## Appendix C: Dockerfile and Space settings

### `Dockerfile` (at the root of the Space repo)

```dockerfile
FROM python:3.11-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
RUN useradd -m -u 1000 user
WORKDIR /home/user/app
ENV HF_HOME=/home/user/.cache/huggingface PYTHONUNBUFFERED=1 DATA_DIR=/home/user/data
COPY --chown=user backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir -r backend/requirements.txt
COPY --chown=user ai ai
RUN pip install --no-cache-dir -e ai
COPY --chown=user contracts contracts
COPY --chown=user backend backend
USER user
WORKDIR /home/user/app/backend
EXPOSE 7860
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860", "--workers", "1"]
```

- One worker: the models are loaded once in memory; a second worker would double the RAM.
- Set `DATA_DIR` and `DUCKDB_PATH` secrets to match (`/home/user/data`, `/home/user/data/stats.duckdb`).

### Space `README.md` header

```yaml
---
title: NyayaSetu API
emoji: ⚖️
colorFrom: indigo
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---
```

---

## Appendix D: troubleshooting

| Problem | Cause | Fix |
|---|---|---|
| Browser shows a CORS error | Origin missing | Add the exact Vercel URL (no trailing slash) to `CORS_ORIGINS` |
| `/api/sections/search` returns 404 | Path parameter route declared first | Declare `/sections/search` before `/sections/{section_id}` |
| Space build fails on torch | Default CUDA wheel is huge | Install the CPU wheel first (Dockerfile above) |
| Space restarts in a loop | Out of memory or start-up crash | Check logs; one worker; whisper `small` int8; models loaded once |
| First query takes 30 s | Models loading lazily | Load and warm up in the lifespan; check `/api/health` |
| History lost after restart | SQLite on the Space's temporary disk | Use the Postgres `DATABASE_URL` |
| DuckDB "database is locked" | Writer and readers at once | Open read-only at runtime; rebuild offline and replace the file |
| Upload of a scanned PDF returns empty text | No text layer | Expected; clear 400 message (OCR is out of scope) |
| Whisper returns wrong language | Auto-detect | Always pass `language="en"` |
