# NyayaSetu – General Playbook (for all 4 members)

> **Read this first, fully, once.** Then work only from your department playbook:
> `01_AI_PLAYBOOK.md`, `02_BACKEND_PLAYBOOK.md` or `03_FRONTEND_PLAYBOOK.md`.
> The API contract in `contracts/api_contract.md` is the one shared source of truth.

---

## Contents

1. What we are building
2. What is already done
3. System architecture
4. Tech stack
5. Repository layout
6. Data: where it lives and who needs what
7. Conventions (IDs, law codes, JSON, errors, code style)
8. API contract summary
9. Environment variables
10. Accounts to create on day 1
11. Timeline, milestones and tracker
12. Day 1 kick-off checklist
13. Staying in sync
14. Git workflow
15. Working with AI coding agents
16. Definition of done
17. Integration and testing plan
18. Deployment overview
19. Demo script and backup plan
20. Report and viva preparation
21. Risks and what to do about them
22. Glossary

---

## 1. What we are building

**NyayaSetu – Indian Legal Research Assistant.** A lawyer or law student describes a case by typing, uploading a document, or speaking. NyayaSetu returns:

1. **A short cited answer**, written by an LLM only from retrieved material.
2. **Similar Supreme Court judgments**, with outcome and match score.
3. **Possible violations**: the IPC sections that likely apply, each with its **BNS equivalent**.
4. **Verified citations**: every section and judgment shown has been checked to exist.
5. **Statistics**: counts of judgments by year, outcome and section.

**USP: IPC→BNS transition awareness.** On 1 July 2024 the IPC, CrPC and Evidence Act were replaced by the BNS, BNSS and BSA. Most existing judgments cite the old laws, and new cases use the new ones. NyayaSetu maps both ways, so a search for "IPC 302" also finds judgments under "BNS 103(1)", and the reverse.

**Scope decisions (final):**

| Decision | Why |
|---|---|
| Supreme Court judgments only (2,533 judgments, 2023–25) | Binding on all courts; openly licensed; feasible size. High Courts can be added later with the same pipeline |
| English only | Data and models are English |
| Audio input yes, video no | Lawyers dictate; video adds nothing |
| Research aid, not legal advice | Shown on every result |

### Features

| ID | Feature | Priority |
|---|---|---|
| F1 | Research query (text → answer + cases + sections + citations) | Core |
| F2 | File input (PDF, DOCX, TXT) | Core |
| F3 | Voice input | Core |
| F4 | Similar-case finder | Core |
| F5 | Possible violations (IPC + BNS) | Core |
| F6 | IPC↔BNS transition search + converter page (USP) | Core |
| F7 | Section lookup fast path ("What is IPC 420?") | Core |
| F8 | Verified citations (validator) | Core |
| F9 | Case detail page | After core |
| F10 | Statistics dashboard | After core |
| F11 | Query history | After core |
| F12 | Accuracy / About page | After core |

Full requirements and acceptance criteria per feature are in section 17 and in each department playbook.

---

## 2. What is already done

| Item | Status | Where |
|---|---|---|
| 14 datasets collected | Done | Soham's laptop `legal_dataset/` (1.5 GB); to be copied to the team Drive |
| `all_sections.jsonl` (2,721 sections of 7 laws) | Done | `legal_dataset/13_sections/` |
| IPC↔BNS mapping CSVs (551 BNS rows, 556 IPC rows, cross-checked) | Done | `legal_dataset/04_mapping/` |
| Golden set (101 test questions, 8 categories) | Done | `legal_dataset/14_golden_set/` |
| BGE-M3 fine-tuned on IL-PCSR | Done. Statutes Acc@10 38.8% → 63.0%; precedents 24.0% → 36.7% | Drive `nyayasetu/bge-m3-ilpcsr`; to push to HF as `sohamdas01/bge-m3-ilpcsr` |
| InLegalBERT v2 fine-tuned on IL-TUR LSI + TF-IDF ensemble | Done. Ensemble Macro-F1 0.399, Micro-F1 0.507, Accuracy@3 84.5% | Hugging Face `sohamdas01/inlegalbert-lsi-ipc` (public) |
| Datasets and fine-tuning report | Done | Claude Doc "NyayaSetu – Datasets and Fine-Tuned Models Report" |

**What remains:** building the application: indexing, API, AI pipeline, frontend, deployment, evaluation.

---

## 3. System architecture

![Architecture](architecture.png)

### Runtime: one research query (F1)

1. The **frontend** sends `POST /api/query` with the user's text.
2. The **backend** (FastAPI) validates it, checks its cache, and calls `nyaya_ai.answer_query()` in a worker thread with a 25-second timeout.
3. The **AI module** (inside the same server process):
   1. **Router** decides: a short "What is IPC 420?"-type question → **lookup** (fast path, no LLM). Everything else → **research**.
   2. **Retrieval** embeds the query with our fine-tuned BGE-M3 and BM25, searches Qdrant, fuses with RRF, and returns the top 5 judgments.
   3. **Section predictor** runs the InLegalBERT + TF-IDF ensemble and returns the likely IPC sections with BNS equivalents.
   4. **Statute search** finds relevant law sections in Qdrant (dense only).
   5. **Answer writer** sends the numbered context `[C1]…[C5]`, `[S1]…[S5]` to the LLM and gets a short answer citing those references.
   6. **Validator** checks every citation exists (sections against `all_sections.jsonl`, cases against Qdrant), removes or flags anything that does not, and builds `citations[]` and `warnings[]`.
4. The backend adds `query_id` and `latency_ms`, saves it to history (SQLite locally, Postgres when deployed), and returns JSON.
5. The frontend renders the answer, cases, section chips and citations.

### Other runtime paths

| Path | Flow |
|---|---|
| Upload (F2) | Frontend → `POST /api/upload` → PyMuPDF / python-docx → text back into the query box |
| Voice (F3) | Browser MediaRecorder → `POST /api/transcribe` → faster-whisper → text back into the query box |
| Section page (F6, F7) | `GET /api/sections/{id}` → in-memory `all_sections.jsonl` + mapping CSVs |
| Case page (F9) | `GET /api/cases/{id}` → DuckDB |
| Statistics (F10) | `GET /api/stats` → DuckDB `GROUP BY` |
| History (F11) | `GET /api/history` → SQLite locally / Postgres when deployed |

### Offline (Colab, run once; re-run for new judgments)

1. **Chunk** the 2,533 judgment PDFs into ~300–500-token chunks, and tag the sections each judgment cites, with both IPC and BNS IDs.
2. **Embed** every chunk with BGE-M3 (dense) and BM25 (sparse), and upsert into Qdrant collection `judgment_chunks`. Embed the 2,721 law sections into `law_sections`.
3. **Build DuckDB** (`stats.duckdb`) with cases, case_sections and paragraphs tables.
4. The **models** stay on the Hugging Face Hub and are downloaded when the server starts.

### New judgments (after launch)

Run `ai/scripts/add_new_judgments.py`. It processes only judgments whose `case_id` is not yet indexed, upserts them, rebuilds the DuckDB rows, and updates `data_as_of`. Old judgments are never re-embedded. Everything is re-embedded only if the embedding model changes.

---

## 4. Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, Axios, Recharts |
| Backend | Python 3.11, FastAPI, Uvicorn, Pydantic v2, pydantic-settings, slowapi |
| File parsing | PyMuPDF (`pymupdf`), python-docx |
| Speech to text | faster-whisper `small`, CPU, int8, English |
| Vector DB | Qdrant Cloud free tier (dense + sparse vectors, RRF fusion) |
| Statistics DB | DuckDB (single file) |
| App DB | SQLite locally, free Postgres when deployed (history), via SQLAlchemy |
| Embeddings | `sohamdas01/bge-m3-ilpcsr` (sentence-transformers) + `Qdrant/bm25` (fastembed) |
| Section predictor | `sohamdas01/inlegalbert-lsi-ipc` (transformers) + TF-IDF ensemble (scikit-learn, joblib) |
| LLM | Gemini or Groq free tier (one is chosen on day 1; both supported by the code) |
| Hosting | Backend + AI: Hugging Face Spaces (Docker, CPU Basic, 16 GB RAM). Frontend: Vercel |
| Offline compute | Google Colab (T4 GPU) |

**Why these:** free, fast to build, and the models need 4–6 GB RAM, which Hugging Face Spaces provides and most free hosts do not.

---

## 5. Repository layout

One GitHub repository, `nyayasetu`:

```text
nyayasetu/
├── AGENTS.md                 # rules for AI coding agents (copy from this zip)
├── README.md                 # how to run everything locally
├── .gitignore                # .env, data/, node_modules/, __pycache__/, *.duckdb, *.db, models/
├── contracts/
│   ├── api_contract.md       # THE source of truth (copy from this zip)
│   └── mocks/                # one JSON per response (copy from this zip)
├── frontend/                 # Frontend A + B
├── backend/                  # Backend member
│   ├── app/
│   ├── scripts/
│   ├── tests/
│   ├── Dockerfile
│   └── requirements.txt
├── ai/                       # AI member
│   ├── nyaya_ai/
│   ├── scripts/
│   ├── eval/
│   ├── tests/
│   └── pyproject.toml
├── docs/                     # these playbooks, report screenshots
└── data/                     # NEVER committed. Local copy of the shared data folder
```

Each member writes only in their own folder. `contracts/` changes need team agreement (section 13).

---

## 6. Data: where it lives and who needs what

### Shared data folder

Soham uploads these to a **private** team Google Drive folder `nyayasetu-data/`. Everyone copies it to `nyayasetu/data/` locally.

```text
data/
├── sections/all_sections.jsonl         # from legal_dataset/13_sections
├── mapping/ipc_to_bns_lookup.csv       # from legal_dataset/04_mapping
├── mapping/bns_ipc_mapping.csv
├── golden/golden_set.json              # from legal_dataset/14_golden_set
├── judgments/metadata/                 # SC metadata parquet (05_sc_judgments)
├── judgments/pdfs/                     # extracted 2023–2025 judgment PDFs
├── chunks.jsonl                        # produced by AI step A3
└── stats.duckdb                        # produced by Backend step B5
```

**Never upload IL-TUR or IL-PCSR data anywhere public.** They are research-only (CC-BY-NC-SA). The fine-tuned models are fine to publish.

For deployment, the backend downloads `sections/`, `mapping/` and `stats.duckdb` from a **private** Hugging Face dataset repo (Backend step B9).

### Who needs what

| File | AI | Backend | Frontend |
|---|---|---|---|
| `all_sections.jsonl` | Yes (embed, validator) | Yes (section lookup) | No |
| Mapping CSVs | Yes (tagging, transition search) | Yes (section equivalents) | No |
| Judgment PDFs + metadata | Yes (chunking) | Yes (DuckDB build) | No |
| `chunks.jsonl` | Produces | Uses | No |
| `golden_set.json` | Yes (evaluation) | Yes (end-to-end tests) | Yes (10 demo questions) |
| `contracts/mocks/*.json` | Yes (fake answer) | Yes (stub routes) | Yes (mock mode) |

### Known facts about the data files

- `all_sections.jsonl` fields: `id, act, act_name, status, section, title, chapter, part, ipc_equivalent, text`.
  - `id` examples: `IPC-302`, `BNS-103`, `CrPC-438`, `IEA-65`, `BNSS-480`, `BSA-63`, `Constitution-21`, `Constitution-Schedule_7`.
  - `status` values: `new`, `in force`, `repealed (replaced by BNS from 1 July 2024)`, `repealed (replaced by BNSS from 1 July 2024)`, `repealed (replaced by BSA from 1 July 2024)`.
  - A few old-law texts contain footnote markers like `1*[...]`; strip them before display or embedding.
- `ipc_to_bns_lookup.csv` columns: `ipc_section, bns_section, subject, change_type`. One IPC section can map to several BNS rows (e.g. IPC 10 → BNS 2(19) and 2(35)). `bns_section` is `DELETED` for 19 IPC sections with no BNS counterpart.
- `bns_ipc_mapping.csv` columns: `bns_section, bns_base, subject, ipc_sections, change_type, change_summary, source`. `change_type` is one of `no_change`, `modified`, `new_in_bns`, `deleted_in_bns`.
- `golden_set.json` is a list of 101 objects: `id, category, question, expected_answer, expected_sections, expected_cases, source, verification, notes`. Categories: ipc_to_bns (20), ipc_to_bns_deleted (4), bns_to_ipc (7), statute_lookup (20), sql_stats (10), similar_case_aila (15), similar_case_ilpcsr (20), insufficient_evidence (5).

---

## 7. Conventions

### IDs and law codes (match the data files exactly)

| Thing | Format | Examples |
|---|---|---|
| Law codes | Exactly as in `all_sections.jsonl` | `IPC`, `CrPC`, `IEA`, `BNS`, `BNSS`, `BSA`, `Constitution` |
| Section ID (base) | `<LAW>-<number>`; must exist in `all_sections.jsonl` | `IPC-302`, `BNS-103`, `Constitution-21` |
| Section ID with subsection | `<LAW>-<number>(<sub>)`, used where the mapping is that precise | `BNS-103(1)`, `BNS-318(4)` |
| Base of a subsection ID | Remove the trailing `(...)` part | `BNS-103(1)` → `BNS-103` |
| Display text | Space instead of hyphen | "IPC 302", "BNS 103(1)", "Article 21" for `Constitution-21` |
| Case ID | `SC-<year>-<n>` assigned in step A3; the dataset's own ID is kept as `source_id` | `SC-2024-1532` |
| Query ID | `q_` + 6 hex characters | `q_8f3a21` |

**Normalising user input to IDs:** "ipc 302", "IPC-302", "Section 302 IPC", "S. 302 of the IPC", "u/s 302 IPC" all become `IPC-302`. "Article 21", "Art. 21" become `Constitution-21`. The same regex module is used by AI and backend: it lives in `ai/nyaya_ai/ids.py`, and the backend imports it.

### JSON

- `snake_case` keys everywhere, including TypeScript types.
- Dates `YYYY-MM-DD`; timestamps ISO 8601 UTC (`2026-12-12T10:42:00Z`).
- Scores are floats 0–1. The frontend converts them to percentages.
- Missing values are `null`, never `""` or `"N/A"`.

### Errors

Every error response is:

```json
{ "error": { "code": "FILE_TOO_LARGE", "message": "Files must be 10 MB or smaller." } }
```

Codes: `INVALID_INPUT` 400, `NOT_FOUND` 404, `FILE_TOO_LARGE` 413, `UNSUPPORTED_TYPE` 415, `RATE_LIMITED` 429, `AI_TIMEOUT` 504, `INTERNAL` 500.

### Code style

- **Python:** `ruff` + `black`, type hints on public functions, `pytest` tests in `tests/`.
- **TypeScript:** ESLint + Prettier (Vite defaults), strict mode, no `any` in API types.
- **Names:** Python `snake_case`; React components `PascalCase`; files for components `PascalCase.tsx`.
- **Secrets:** only in `.env` (never committed). Commit `.env.example` with empty values.

---

## 8. API contract summary

Full request/response JSON is in `contracts/api_contract.md`; mocks are in `contracts/mocks/`.

| # | Method and path | Purpose | Owner |
|---|---|---|---|
| 1 | `POST /api/query` | Research query → answer, similar cases, possible sections, citations | Backend + AI |
| 2 | `POST /api/upload` | PDF/DOCX/TXT → text | Backend |
| 3 | `POST /api/transcribe` | Audio → text | Backend |
| 4 | `GET /api/sections/{section_id}` | Section text + IPC↔BNS equivalents | Backend |
| 4b | `GET /api/sections/search?q=&law=` | Search sections | Backend |
| 5 | `GET /api/cases/{case_id}` | Judgment detail | Backend |
| 6 | `GET /api/stats` | Counts for charts | Backend |
| 7 | `GET /api/history`, `GET /api/history/{query_id}`, `DELETE /api/history/{query_id}` | Past queries | Backend |
| 8 | `GET /api/health` | Status, data freshness | Backend |

The AI module exposes exactly these Python functions to the backend:

```python
load_models() -> None
answer_query(query: str, top_k_cases: int = 5) -> dict   # /api/query body minus query_id, latency_ms
predict_sections(text: str, top_n: int = 5) -> list[dict]
search_cases(text: str, k: int = 5) -> list[dict]
```

---

## 9. Environment variables

Commit `.env.example` with these names and empty values.

| Variable | Used by | Example / note |
|---|---|---|
| `QDRANT_URL` | AI, backend | `https://xxxx.cloud.qdrant.io:6333` |
| `QDRANT_API_KEY` | AI, backend | from Qdrant Cloud |
| `HF_TOKEN` | AI, backend | read token (write token only on Colab for pushing models) |
| `LLM_PROVIDER` | AI | `gemini` or `groq` |
| `LLM_API_KEY` | AI | key for that provider |
| `LLM_MODEL` | AI | a current fast model of that provider (e.g. a Gemini Flash model or `llama-3.3-70b-versatile` on Groq) |
| `EMBED_MODEL` | AI | `sohamdas01/bge-m3-ilpcsr` |
| `LSI_MODEL` | AI | `sohamdas01/inlegalbert-lsi-ipc` |
| `DATA_DIR` | AI, backend | `../data` locally, `/data` in Docker |
| `DATA_REPO` | backend | private HF dataset repo, e.g. `sohamdas01/nyayasetu-data` |
| `DUCKDB_PATH` | backend | `${DATA_DIR}/stats.duckdb` |
| `DATABASE_URL` | backend | `sqlite:///./nyaya.db` locally; free Postgres (Neon or Supabase) when deployed, because the Space's disk is temporary |
| `USE_MOCK_AI` | backend | `true` until day 8, then `false` |
| `CORS_ORIGINS` | backend | `http://localhost:5173,https://<app>.vercel.app` |
| `VITE_API_URL` | frontend | `http://localhost:8000` or the Space URL |
| `VITE_USE_MOCKS` | frontend | `true` until the real API is ready |

---

## 10. Accounts to create on day 1

| Account | Owner | Used for | Share with |
|---|---|---|---|
| GitHub repo `nyayasetu` (private) | Backend member | Code | Everyone (write access) |
| Google Drive folder `nyayasetu-data` (private) | Soham | Data files | Everyone |
| Qdrant Cloud free cluster | AI member | Vector DB | Backend (API key via secure chat) |
| Hugging Face (existing `sohamdas01`) | Soham | Models, private data repo, Space | Backend (read token) |
| Gemini or Groq API key | AI member | LLM | Backend (for deployment secrets) |
| Vercel | Frontend A | Frontend hosting | Frontend B |
| Neon or Supabase free Postgres | Backend | Query history in production | — |

Never paste keys into the repo, the group chat or an AI agent. Share them one-to-one and put them only in `.env` or the hosting dashboard's secrets.

---

## 11. Timeline, milestones and tracker

15 working days. Day 1 = kick-off day.

| Week | Goal |
|---|---|
| Week 1 (days 1–5) | Everything built against mocks; real section lookup, upload and voice; judgments indexed in Qdrant |
| Week 2 (days 6–10) | Real AI connected; deployed end to end; F1–F8 working |
| Week 3 (days 11–15) | F9–F12, evaluation, polish, report material, demo rehearsal |

### Milestones

| By | Must be true | Checked by |
|---|---|---|
| Day 1 | Repo, contract and mocks committed; accounts created; app shell running | Everyone at the end-of-day call |
| Day 2 | Backend with mock routes deployed; fake `answer_query()`; shared UI components merged | Frontend A calls the deployed URL |
| Day 5 | Frontend fully clickable on mocks; real section lookup, upload, voice; Qdrant indexed | Team demo to each other |
| Day 8 | Real `answer_query()` running inside the backend | 10 golden questions via `/docs` |
| Day 10 | F1–F8 end to end on the deployed app | Full journey on a phone and a laptop |
| Day 15 | F9–F12 done; evaluation numbers; screenshots; demo rehearsed twice | Mock viva |

### Tracker (copy into a shared sheet or keep in this file; update daily)

| Step | Owner | Days | Needs | Done |
|---|---|---|---|---|
| A1 Package skeleton + fake answer | AI | 1–2 | — | [ ] |
| A2 Publish BGE-M3 to HF | AI | 1 | — | [ ] |
| A3 Chunk judgments + tag sections | AI | 2–3 | data folder | [ ] |
| A4 Embed + upload to Qdrant | AI | 3–4 | A3 | [ ] |
| A5 Retrieval (hybrid + transition) | AI | 4–5 | A4 | [ ] |
| A6 Section prediction | AI | 5 | — | [ ] |
| A7 Router | AI | 6 | — | [ ] |
| A8 Answer writer | AI | 6–7 | — | [ ] |
| A9 Validator | AI | 7 | — | [ ] |
| A10 Put it together | AI | 8 | A5–A9 | [ ] |
| A11 Evaluation + update job | AI | 11–15 | A10 | [ ] |
| B1 Skeleton with mocks, deployed | Backend | 1–2 | — | [ ] |
| B2 Sections + IPC↔BNS | Backend | 2 | data folder | [ ] |
| B3 File upload | Backend | 3 | — | [ ] |
| B4 Voice transcription | Backend | 3–4 | — | [ ] |
| B5 DuckDB stats + case details | Backend | 4–5 | A3 | [ ] |
| B6 Query history | Backend | 5 | — | [ ] |
| B7 Connect the real AI | Backend | 6–8 | A1, A10 | [ ] |
| B8 Hardening + tests | Backend | 8–9 | — | [ ] |
| B9 Final deployment | Backend | 9–10 | B7 | [ ] |
| B10 Support, measurements, update job | Backend | 11–15 | — | [ ] |
| FA1 App shell + API layer | Frontend A | 1 | — | [ ] |
| FA2 Search page | Frontend A | 2–3 | FA1 | [ ] |
| FA3 Results page | Frontend A | 3–5 | FB1 | [ ] |
| FA4 Waiting, empty, error states | Frontend A | 5 | FA3 | [ ] |
| FA5 Switch to real API | Frontend A | 6–10 | B1, B7 | [ ] |
| FA6 Polish + deploy | Frontend A | 11–15 | — | [ ] |
| FB1 Design system | Frontend B | 1–2 | — | [ ] |
| FB2 Section lookup + converter | Frontend B | 2–4 | FA1 | [ ] |
| FB3 Case detail | Frontend B | 4–5 | FA1 | [ ] |
| FB4 Statistics dashboard | Frontend B | 5–7 | — | [ ] |
| FB5 History page | Frontend B | 7 | — | [ ] |
| FB6 Home + Accuracy pages | Frontend B | 6–10 | — | [ ] |
| FB7 Responsive check + polish | Frontend B | 11–15 | — | [ ] |

### Hand-offs that unblock others (deliver these on time above all else)

| Hand-off | From | To | By |
|---|---|---|---|
| `contracts/` committed | Everyone | Everyone | Day 1 |
| App shell + routes | Frontend A | Frontend B | Day 1 evening |
| Shared components | Frontend B | Frontend A | Day 2 |
| Deployed mock API URL | Backend | Frontend A + B | Day 2 |
| Fake `nyaya_ai` package | AI | Backend | Day 2 |
| `chunks.jsonl` | AI | Backend | Day 3 |
| Real `nyaya_ai` | AI | Backend | Day 8 |
| Real API deployed | Backend | Frontend A + B | Day 8–10 |

---

## 12. Day 1 kick-off checklist (all together, 2–3 hours)

- [ ] Everyone reads this playbook (30 min, silently).
- [ ] Decide the LLM provider (Gemini or Groq) and the exact model name; write it in `.env.example`.
- [ ] Backend creates the GitHub repo with the layout in section 5, `.gitignore`, `README.md`.
- [ ] Copy `AGENTS.md`, `contracts/` and these playbooks (into `docs/`) from the zip into the repo. Commit to `main`.
- [ ] Soham uploads the data folder (section 6) to the team Drive; everyone downloads it to `nyayasetu/data/`.
- [ ] Create the accounts in section 10.
- [ ] Each member reads their own department playbook and asks questions now.
- [ ] Everyone creates their first branch and starts step 1.
- [ ] End of day: 15-minute call — each shows what runs.

---

## 13. Staying in sync

### Daily stand-up (10 minutes, same time every day)

Each person answers three questions:

1. What did I finish yesterday?
2. What will I finish today?
3. What is blocking me?

Update the tracker before the stand-up.

### Changing the API contract

1. Propose the change in the group chat, saying the field, the old shape, the new shape and why.
2. Everyone affected agrees.
3. One person updates `contracts/api_contract.md` **and** the matching mock JSON in one commit titled `CONTRACT: <change>`.
4. Backend updates `schemas.py`; frontend updates `src/types/api.ts`; AI updates its return values.

Never change a field silently. A silent change breaks someone else's work.

### When blocked

If you are blocked for more than 2 hours, say so in the group chat. Then work on the next step that does not depend on the blocker, using mocks.

### Weekly integration sessions

- **Day 5 evening:** everyone demos their part on mocks.
- **Day 8:** backend + AI integration session, all four on a call.
- **Day 10:** full end-to-end test on the deployed app.

---

## 14. Git workflow

```bash
# start a step
git checkout main && git pull
git checkout -b feature/b3-upload

# work, then commit with the step ID first
git add backend/app/routers/upload.py backend/tests/test_upload.py
git commit -m "B3: add file upload endpoint with size and type checks"

# push and open a pull request
git push -u origin feature/b3-upload
```

- `main` must always run. Nobody pushes directly to `main`.
- One branch per step: `feature/<step>-<short-name>`.
- Open a pull request; **one teammate reviews** (any member); squash-merge.
- Pull `main` into your branch daily: `git pull origin main`.
- Never commit: `.env`, `data/`, `*.duckdb`, `*.db`, model files, `node_modules/`, research datasets.

---

## 15. Working with AI coding agents (Claude Code, Cursor, Copilot)

Every playbook step includes a ready-made **agent prompt**. To get good code:

1. Put `AGENTS.md` (from this zip) at the repo root. Most agents read it automatically, and it tells them the rules.
2. In each agent session, paste or reference:
   - `contracts/api_contract.md`
   - your department playbook's **Context** section
   - the step you are doing
3. Paste the step's agent prompt. Ask for **only that step**.
4. Run it. Check the step's **Done when** line. Read the diff before committing.
5. One step = one agent session = one commit.

**Agents must never:**

- change `contracts/`, another member's folder, or file names fixed in section 5
- add new dependencies without telling the team
- hard-code keys, URLs or file paths; config comes from environment variables
- delete or weaken tests to make them pass

**If an agent goes off track:** stop it, `git restore .`, and give a smaller, more specific prompt.

---

## 16. Definition of done (every step)

1. It matches the API contract and the step's **Done when** line.
2. Python steps have passing `pytest` tests; frontend steps work at 375 px and 1280 px.
3. No secrets, data files or debug prints are committed.
4. A teammate reviewed and merged the pull request.
5. The tracker row is ticked.

---

## 17. Integration and testing plan

### Feature acceptance criteria

| ID | Done when |
|---|---|
| F1 | 10 golden-set questions return complete results in under 10 s each on the deployed app |
| F2 | A 20-page PDF extracts in under 5 s; wrong type or size shows a clear error |
| F3 | A 30-second clip transcribes in under 15 s; text is editable before sending |
| F4 | Top 5 cases with title, year, outcome, score, snippet, sections; results for 20 IL-PCSR test queries look relevant |
| F5 | Every shown section has a BNS mapping or a "may be another Act's section" label |
| F6 | "IPC 302" and "BNS 103(1)" return the same mapping; searching either finds cases citing the other |
| F7 | "What is IPC 420?" answers in under 1 s without the LLM |
| F8 | A planted fake citation ("IPC 999", "[C9]") never shows as verified |
| F9 | Any case from the results opens in under 2 s |
| F10 | Filter change redraws in under 1 s; totals match DuckDB |
| F11 | History survives a server restart |
| F12 | Numbers match the fine-tuning report |

### Rules for every feature

- English only, for input and output.
- Disclaimer on every result: **"Research aid, not legal advice. Verify with the official text."**
- Show "Judgments indexed up to <date>" from `data_as_of`.
- Speed: lookup under 1 s; research under 10 s; visible progress while waiting.
- Every failure shows a readable message. Never show a blank screen.
- Uploaded files and audio are processed in memory and not stored. Only the query text goes into history.
- Every page works at 375 px width.

### Test layers

| Layer | Who | Tool |
|---|---|---|
| Unit tests (AI functions) | AI | pytest, mocked Qdrant/LLM |
| API tests (every endpoint + errors) | Backend | pytest + httpx `TestClient` |
| Contract check (responses match mocks' keys) | Backend + AI | pytest comparing keys to `contracts/mocks/*.json` |
| UI checks (every page, every state) | Frontend | manual checklist + browser dev tools |
| End-to-end (golden set) | AI runs, everyone reviews | `ai/eval/run_golden.py` against the deployed URL |

---

## 18. Deployment overview

| Part | Where | Who | How |
|---|---|---|---|
| Backend + AI | Hugging Face Space (Docker, CPU Basic) | Backend | Push to the Space's git repo; secrets in Space settings |
| Data for backend | Private HF dataset repo | Soham / Backend | Downloaded at container start |
| Qdrant | Qdrant Cloud | AI | Created once in A4 |
| Frontend | Vercel | Frontend A | Import GitHub repo, root `frontend/`, env `VITE_API_URL` |

The free Space sleeps after a period of inactivity, so open it 5 minutes before any demo.

---

## 19. Demo script and backup plan

### 7-minute demo

1. **Problem (30 s):** Lawyers juggle old and new criminal laws; research is slow.
2. **Text query (2 min):** paste a murder-over-land-dispute fact pattern. Show the cited answer, similar cases, and "IPC 302 → BNS 103(1)". Click a citation to show it is verified.
3. **Voice (45 s):** speak a cheating case and show it transcribed into the box.
4. **PDF (45 s):** upload a judgment PDF and run it.
5. **Converter (1 min):** IPC 420 ↔ BNS 318(4) side by side; "Find judgments citing either".
6. **Statistics (45 s):** filter by IPC 302.
7. **Accuracy page (1 min):** fine-tuning results.

### Backups

| Problem | Backup |
|---|---|
| LLM API down or rate-limited | The backend returns cases + sections without the written answer, with a warning; the demo continues |
| Space asleep or slow | Open it 5 minutes early; keep a recorded screen video of the full demo |
| No internet | Run backend and frontend locally on one laptop (Qdrant still needs internet, so keep the video ready) |

---

## 20. Report and viva preparation

Each member collects material for the report from day 1:

| Member | Collects |
|---|---|
| AI | Fine-tuning results (already in the report doc), indexing stats (chunk count, time), golden-set evaluation table, latency per stage |
| Backend | API list (from `/docs`), deployment diagram, response-time measurements, test count |
| Frontend A | Screenshots of the search and results journey (desktop + mobile) |
| Frontend B | Screenshots of the converter, case, stats, history and accuracy pages |

### Likely viva questions (everyone should be able to answer)

| Question | Short answer |
|---|---|
| Why only Supreme Court judgments? | Binding on all courts, openly licensed, feasible size; the pipeline supports High Courts later |
| How do you handle new judgments? | An update job embeds only new ones and adds them; old ones are never re-embedded |
| How do you stop the LLM from inventing citations? | It only sees retrieved context, and the validator checks every citation against real records before display |
| Why fine-tune BGE-M3? | Base model was below keyword search on Indian judgments; fine-tuning raised statute Acc@10 from 38.8% to 63.0% |
| Why an ensemble for sections? | TF-IDF is strong on keywords and rare sections, InLegalBERT on meaning; together they give the best Micro-F1 and Accuracy@3 (84.5%) |
| What is RRF? | Reciprocal Rank Fusion: score = Σ 1/(60 + rank) across BM25 and dense rankings |
| What is MRR? | Mean of 1/rank of the first correct result; 1.0 = always first |
| What happens with IPC 124A (sedition)? | Mapping marks it deleted in BNS; the converter shows the closest provision (BNS 152) with a note |

---

## 21. Risks and what to do about them

| Risk | Sign | Action |
|---|---|---|
| Qdrant free tier runs out of memory | Upload errors or slow search | Use int8 scalar quantization with original vectors on disk (AI playbook A4) |
| Space runs out of RAM | Container restarts | Load models once; use int8 whisper; drop whisper to `base` if needed |
| LLM rate limits | 429 errors | Cache answers; retry once; fall back to no-answer mode |
| PDF text extraction is messy | Garbage snippets | Clean headers/footers in A3; show paragraph text, not raw page text |
| A member falls behind | Tracker rows late | Raise it at stand-up; others take over unstarted steps |
| Contract drift | Frontend errors after merges | Follow the contract change process; contract tests in CI |
| Running out of time | Day 10 milestone missed | Cut F11 and F12 first, then F10; never cut F1–F8 |

---

## 22. Glossary

| Term | Meaning |
|---|---|
| IPC / CrPC / IEA | Old criminal laws (Indian Penal Code, Code of Criminal Procedure, Indian Evidence Act), replaced on 1 July 2024 |
| BNS / BNSS / BSA | New laws (Bharatiya Nyaya Sanhita, Bharatiya Nagarik Suraksha Sanhita, Bharatiya Sakshya Adhiniyam) |
| Embedding | A list of numbers representing text meaning; similar texts have close embeddings |
| BGE-M3 | Our embedding model, fine-tuned on Indian Supreme Court data |
| BM25 | Classic keyword-ranking algorithm |
| RRF | Reciprocal Rank Fusion, merges rankings from BM25 and embeddings |
| Qdrant | Vector database that stores embeddings and searches them fast |
| InLegalBERT | BERT model pre-trained on Indian judgments; we fine-tuned it to predict IPC sections |
| TF-IDF | Word-weighting method; used with Logistic Regression as the second half of the section ensemble |
| LSI | Legal Statute Identification: predicting which sections apply to case facts |
| Chunk | A 300–500-token piece of a judgment, the unit we embed and search |
| Golden set | Our 101 hand-checked test questions for end-to-end evaluation |
| Mock | Fake but correctly shaped JSON used before the real API is ready |
