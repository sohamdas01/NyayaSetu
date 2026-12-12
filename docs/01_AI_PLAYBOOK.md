# NyayaSetu – AI Playbook (AI member)

> Read `00_GENERAL_PLAYBOOK.md` and `contracts/api_contract.md` first.
> You own `ai/`: the `nyaya_ai` package, the offline indexing scripts, the Qdrant collections and the evaluation.

---

## Contents

- Context (paste this into your coding agent)
- What you deliver
- Setup
- A1. Package skeleton with a fake answer
- A2. Publish the BGE-M3 model
- A3. Chunk the judgments and tag sections
- A4. Embed and upload to Qdrant
- A5. Retrieval
- A6. Section prediction
- A7. Router
- A8. Answer writer
- A9. Validator
- A10. Put it together
- A11. Evaluation and the new-judgment update job
- Appendix A: `ids.py` specification
- Appendix B: answer writer prompt
- Appendix C: validator algorithm
- Appendix D: performance budget
- Appendix E: troubleshooting

---

## Context (paste this into your coding agent)

```text
Project: NyayaSetu, an Indian legal research assistant (final-year B.Tech project).
I own the ai/ folder: a Python 3.11 package nyaya_ai that the FastAPI backend imports.
The backend calls only: load_models(), answer_query(query, top_k_cases=5),
predict_sections(text, top_n=5), search_cases(text, k=5). Their return shapes are in
contracts/api_contract.md and must match exactly (snake_case keys).
Data (local folder data/, never committed):
- data/sections/all_sections.jsonl: 2,721 law sections; fields id, act, act_name, status,
  section, title, chapter, part, ipc_equivalent, text; ids like IPC-302, BNS-103, CrPC-438,
  IEA-65, BNSS-480, BSA-63, Constitution-21.
- data/mapping/ipc_to_bns_lookup.csv: ipc_section, bns_section, subject, change_type
  (bns_section may be DELETED; one IPC row can map to several BNS rows).
- data/mapping/bns_ipc_mapping.csv: bns_section, bns_base, subject, ipc_sections, change_type,
  change_summary, source.
- data/judgments/: Supreme Court judgment PDFs (2023-2025) + metadata parquet.
Models on Hugging Face: sohamdas01/bge-m3-ilpcsr (sentence-transformers embedding, 1024-d),
sohamdas01/inlegalbert-lsi-ipc (InLegalBERT multi-label over 100 IPC sections + lsi_config.json
+ tfidf_ensemble.joblib). Vector DB: Qdrant Cloud, collections judgment_chunks (dense 'dense'
1024 cosine + sparse 'bm25') and law_sections (dense). LLM: Gemini or Groq via env vars.
Config comes only from environment variables (see config.py). No hard-coded keys or paths.
Every public function has type hints and pytest tests. Never change contracts/.
```

---

## What you deliver

| Deliverable | Used by | By |
|---|---|---|
| `nyaya_ai` package with fake responses | Backend | Day 2 |
| `nyaya_ai.ids` (section ID parsing) | Backend (section lookup) | Day 2 |
| `data/chunks.jsonl` | Backend (DuckDB) | Day 3 |
| Qdrant collections `judgment_chunks`, `law_sections` | Retrieval | Day 4 |
| Real `nyaya_ai` | Backend | Day 8 |
| Golden-set evaluation results + update job | Report, demo | Day 15 |

---

## Setup

```bash
cd nyayasetu/ai
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -e ".[dev]"
cp ../.env.example ../.env   # then fill QDRANT_*, HF_TOKEN, LLM_*
pytest -q
```

`pyproject.toml` dependencies:

```toml
[project]
name = "nyaya_ai"
version = "0.1.0"
requires-python = ">=3.10"
dependencies = [
  "sentence-transformers>=3.0", "transformers>=4.44", "torch", "scikit-learn", "joblib",
  "qdrant-client>=1.12", "fastembed>=0.4", "huggingface_hub", "pandas", "pyarrow",
  "pymupdf", "google-genai", "groq", "python-dotenv", "tqdm",
]
[project.optional-dependencies]
dev = ["pytest", "ruff", "black"]
```

Count tokens with the BGE-M3 tokenizer (`AutoTokenizer.from_pretrained("BAAI/bge-m3")`), not a word count.

**Important:** install CPU-only PyTorch on the server to save space: `pip install torch --index-url https://download.pytorch.org/whl/cpu`. On Colab use the default GPU build.

Package layout:

```text
ai/
├── nyaya_ai/
│   ├── __init__.py      # load_models, answer_query, predict_sections, search_cases
│   ├── config.py        # env vars
│   ├── ids.py           # section ID parsing (Appendix A)
│   ├── mapping.py       # IPC<->BNS maps from the CSVs
│   ├── sections.py      # all_sections.jsonl in memory
│   ├── retrieval.py     # Qdrant hybrid search
│   ├── lsi.py           # InLegalBERT + TF-IDF ensemble
│   ├── router.py        # lookup vs research
│   ├── writer.py        # LLM answer
│   ├── validator.py     # citation checks
│   └── fake.py          # mock responses (A1)
├── scripts/
│   ├── chunk_judgments.py
│   ├── embed_upload.py
│   └── add_new_judgments.py
├── eval/
│   └── run_golden.py
└── tests/
```

---

## A1. Package skeleton with a fake answer (days 1–2)

**Goal:** the backend can integrate on day 2, long before the real AI exists.

**How:**

1. Create the layout above.
2. `config.py` reads every variable in the general playbook §9 with defaults for local use.
3. `fake.py` loads `contracts/mocks/query_research.json` and `query_lookup.json`.
4. `__init__.py`: if env `NYAYA_FAKE=1` (default during week 1), each function returns mock data:
   - `answer_query` → the research mock without `query_id` and `latency_ms`; if the query matches the lookup regex, the lookup mock.
   - `predict_sections` → mock `possible_sections`; `search_cases` → mock `similar_cases`.
5. Write `ids.py` for real now (Appendix A). The backend needs it on day 2.
6. Tests: every returned dict has exactly the contract's keys.

**Agent prompt:**

```text
Create the Python package ai/nyaya_ai exactly as laid out in the pasted playbook (config.py,
ids.py, mapping.py, sections.py, retrieval.py, lsi.py, router.py, writer.py, validator.py,
fake.py, __init__.py) with pyproject.toml. config.py reads env vars with python-dotenv.
__init__.py exports load_models(), answer_query(query, top_k_cases=5), predict_sections(text,
top_n=5), search_cases(text, k=5). When env NYAYA_FAKE == "1", they return data from
contracts/mocks/query_research.json (answer_query without query_id and latency_ms; use
query_lookup.json when the query looks like "What is IPC 420" / "Article 21"). Other modules
contain only function stubs with docstrings. Implement ids.py fully per the pasted Appendix A,
with pytest cases for every example listed there. Add tests that compare returned keys to the
mock files' keys.
```

**Done when:** the backend can `pip install -e ../ai` and `from nyaya_ai import answer_query` returns valid mock data; all `ids.py` tests pass.

---

## A2. Publish the BGE-M3 model (day 1)

**Goal:** both fine-tuned models load by name on any machine.

**How (Colab):**

```python
from google.colab import drive; drive.mount("/content/drive")
from huggingface_hub import login; login()              # WRITE token
from sentence_transformers import SentenceTransformer
m = SentenceTransformer("/content/drive/MyDrive/nyayasetu/bge-m3-ilpcsr")
m.push_to_hub("sohamdas01/bge-m3-ilpcsr", private=False)
```

Then add a `README.md` model card on the Hub with:

- YAML header: `license: cc-by-nc-sa-4.0`, `base_model: BAAI/bge-m3`, `datasets: [Exploration-Lab/IL-PCSR]`, `library_name: sentence-transformers`, `pipeline_tag: sentence-similarity`, `language: en`.
- What it is, how it was trained (one paragraph), the two results tables (precedents, statutes), and credits to IL-PCSR and BAAI.

Also check that `sohamdas01/inlegalbert-lsi-ipc` shows the licence tag. If not, fix the YAML header in its README.

**Done when:** `SentenceTransformer("sohamdas01/bge-m3-ilpcsr")` works on your laptop.

---

## A3. Chunk the judgments and tag sections (days 2–3)

**Goal:** `data/chunks.jsonl`, about 76,000 chunks, each tagged with the case and the sections it cites (IPC and BNS both).

**Inputs:** the judgment PDFs (2023–2025) and the metadata parquet in `data/judgments/`.

### Step 1: inspect the metadata first

```python
import pandas as pd, glob
m = pd.concat(pd.read_parquet(f) for f in glob.glob("data/judgments/metadata/*.parquet"))
print(m.shape); print(m.columns.tolist()); print(m.head(3).T)
```

Find the columns for: title (or petitioner + respondent), decision date, judges/bench, outcome/disposal, and the PDF path or file name. Write the mapping at the top of the script:

```python
COLS = {"title": "...", "date": "...", "bench": "...", "disposal": "...", "pdf": "...", "source_id": "..."}
```

Keep only rows whose PDF exists (2023–2025). Expect 2,533.

### Step 2: assign case IDs

Sort by date, then within each year number them: `SC-2024-0001`, `SC-2024-0002`… Save `data/judgments/case_ids.csv` (`case_id, source_id, pdf`) so IDs never change on re-runs. New judgments get the next free number.

### Step 3: extract and clean text

- PyMuPDF: `page.get_text("text")` per page.
- Remove lines that repeat on more than half the pages (headers/footers), page numbers (`^\s*\d+\s*$`), and digital-signature blocks ("Signature Not Verified", "Digitally signed by").
- Join hyphenated line breaks; collapse whitespace.
- Paragraphs: split on numbered paragraph starts (`^\s*\d{1,3}\.\s`) when present, else on blank lines.

### Step 4: chunk

- Merge consecutive paragraphs until 300–500 tokens (count with the BGE-M3 tokenizer). Split any single paragraph over 500 tokens by sentences.
- 50-token overlap between consecutive chunks of the same judgment.
- `chunk_id` = `<case_id>-<chunk_no:03d>`.

### Step 5: tag sections (powers the USP)

- Run `ids.find_section_ids()` over the whole judgment text.
- For each IPC ID, add its BNS equivalents from `mapping.py` (and the reverse for BNS IDs; also CrPC↔BNSS and IEA↔BSA if you have those maps; if not, skip them).
- Store the de-duplicated list as `sections_all` on every chunk of that judgment, and also keep `sections_cited` (only what the judgment actually wrote).

### Step 6: outcome

1. If the metadata has a disposal column, map its values to: `Appeal allowed`, `Appeal dismissed`, `Partly allowed`, `Disposed of`, `Unknown`.
2. Else scan the last 3 paragraphs for phrases: "appeal is allowed" / "appeals are allowed" → allowed; "dismissed" → dismissed; "partly allowed" / "partially allowed" → partly; "disposed of" → disposed. Otherwise `Unknown`.

### Output

One JSON object per line:

```json
{"chunk_id": "SC-2024-1532-004", "case_id": "SC-2024-1532", "source_id": "...", "title": "State of X v. Y",
 "date": "2024-03-14", "year": 2024, "bench": ["Justice A"], "outcome": "Appeal dismissed",
 "sections_cited": ["IPC-302", "IPC-34"], "sections_all": ["IPC-302", "IPC-34", "BNS-103(1)", "BNS-3(5)"],
 "chunk_no": 4, "para_from": 9, "para_to": 12, "text": "..."}
```

Also write `data/judgments/paragraphs.jsonl` (`case_id, no, text`) for the backend's case page.

**Agent prompt:**

```text
Write ai/scripts/chunk_judgments.py following the pasted playbook step A3 exactly. Inputs:
data/judgments/metadata/*.parquet and data/judgments/pdfs/. Use a COLS dict at the top for the
metadata column names (I will fill it). Assign stable case IDs SC-<year>-<4-digit n> sorted by
date and persist them in data/judgments/case_ids.csv (reuse existing IDs on re-runs). Extract
text with PyMuPDF, remove repeated headers/footers, page numbers and signature blocks, split into
paragraphs (numbered paragraphs first, else blank lines), merge into 300-500 token chunks with
50-token overlap using the BGE-M3 tokenizer (AutoTokenizer 'BAAI/bge-m3'). Tag sections with
nyaya_ai.ids.find_section_ids and expand with nyaya_ai.mapping both ways into sections_all;
keep sections_cited separately. Detect outcome from metadata or from the last 3 paragraphs.
Write data/chunks.jsonl and data/judgments/paragraphs.jsonl. Use multiprocessing for PDFs, a
tqdm bar, and print totals plus 3 random sample chunks at the end. Skip and log PDFs that fail.
```

**Done when:**

- About 76,000 chunks are written; every one of the 2,533 judgments has at least one chunk.
- A random sample of 10 chunks reads cleanly, with no headers or signature text.
- At least 60% of judgments have one or more `sections_cited` (Supreme Court criminal and civil mix, so not all will).
- `chunks.jsonl` and `paragraphs.jsonl` are uploaded to the team Drive and the backend is told.

**Pitfalls:**

- Scanned PDFs give no text. Log them; skip them for now.
- "Section 302 read with Section 34 IPC" must give both IDs. Test `find_section_ids` on 20 real sentences.
- Some judgments cite "Section 438 CrPC": that is CrPC, not IPC. Law detection matters.

---

## A4. Embed and upload to Qdrant (days 3–4, Colab T4)

**Goal:** both collections in Qdrant Cloud, fast and within the free tier.

### Create a Qdrant Cloud cluster

Free tier, region nearest to India. Copy the URL and API key to `.env` and Colab secrets.

### Collection settings (fit the free tier)

```python
from qdrant_client import QdrantClient, models
client = QdrantClient(url=QDRANT_URL, api_key=QDRANT_API_KEY, timeout=120)

client.create_collection(
    "judgment_chunks",
    vectors_config={"dense": models.VectorParams(size=1024, distance=models.Distance.COSINE, on_disk=True)},
    sparse_vectors_config={"bm25": models.SparseVectorParams(modifier=models.Modifier.IDF)},
    quantization_config=models.ScalarQuantization(
        scalar=models.ScalarQuantizationConfig(type=models.ScalarType.INT8, always_ram=True)),
    on_disk_payload=True,
)
for field, schema in [("case_id", "keyword"), ("year", "integer"), ("outcome", "keyword"), ("sections_all", "keyword")]:
    client.create_payload_index("judgment_chunks", field, field_schema=schema)

client.create_collection(
    "law_sections",
    vectors_config={"dense": models.VectorParams(size=1024, distance=models.Distance.COSINE)},
)
```

Int8 quantization keeps the in-RAM vectors around 80 MB instead of 310 MB; the originals stay on disk for re-scoring.

### Embedding

```python
from sentence_transformers import SentenceTransformer
from fastembed import SparseTextEmbedding
dense = SentenceTransformer("sohamdas01/bge-m3-ilpcsr", device="cuda"); dense.max_seq_length = 512
bm25 = SparseTextEmbedding("Qdrant/bm25")

for batch in batches(chunks, 256):
    texts = [c["text"] for c in batch]
    dv = dense.encode(texts, batch_size=32, normalize_embeddings=True, convert_to_numpy=True)
    sv = list(bm25.embed(texts))
    points = [models.PointStruct(
        id=stable_id(c["chunk_id"]),
        vector={"dense": dv[i].tolist(), "bm25": models.SparseVector(indices=sv[i].indices.tolist(), values=sv[i].values.tolist())},
        payload={k: c[k] for k in ["chunk_id", "case_id", "title", "date", "year", "outcome", "sections_all", "chunk_no", "text"]},
    ) for i, c in enumerate(batch)]
    client.upsert("judgment_chunks", points=points, wait=False)
```

- `stable_id(s)` = first 15 hex digits of `sha1(s)` as an integer, so re-runs overwrite instead of duplicating.
- Save progress (last batch index) to Drive every 20 batches so a Colab disconnect can resume.
- For `law_sections`: text to embed = `"{title}. {text}"` (first 2,000 characters, footnote markers removed). Payload: `section_id, law, number, title, status`.

**Expect:** about 30–60 minutes for the judgments on a T4; about 1 minute for sections.

**Agent prompt:**

```text
Write ai/scripts/embed_upload.py for Google Colab following the pasted playbook step A4: create
the two collections with exactly the given settings (dense 1024 cosine on_disk, sparse bm25 with
IDF modifier, int8 scalar quantization always_ram, on_disk_payload, payload indexes). Read
data/chunks.jsonl, embed with SentenceTransformer('sohamdas01/bge-m3-ilpcsr') on cuda (max_seq
512, batch 32, normalize) and fastembed SparseTextEmbedding('Qdrant/bm25'), upsert in batches of
256 with stable integer ids from sha1(chunk_id), and checkpoint the last finished batch to a
file so the script resumes after a disconnect. Then embed data/sections/all_sections.jsonl into
law_sections (text = title + '. ' + text[:2000], strip footnote markers like '1*[' and ']').
Flags: --recreate, --only sections|judgments. Read QDRANT_URL/QDRANT_API_KEY from env. Print
final point counts.
```

**Done when:** Qdrant shows `judgment_chunks` ≈ number of chunks and `law_sections` = 2,721; a test query from Colab returns sensible results.

---

## A5. Retrieval (days 4–5)

**Goal:** `search_cases()` and `search_sections()` that match the fine-tuning notebook's behaviour.

### Design (client-side RRF, same as the notebook)

1. Embed the query: dense (BGE-M3, CPU) and sparse (`bm25.query_embed`).
2. Run in parallel:
   - **List D:** dense search on `judgment_chunks`, limit 100.
   - **List B:** BM25 search on `judgment_chunks`, limit 100.
   - **List T (transition, only if the query names sections):** dense search with filter `sections_all` matches any of the expanded IDs (IPC + BNS), limit 100.
3. **Collapse each list to cases:** keep each case's best-ranked chunk.
4. **RRF over cases:** `score(case) = Σ 1 / (60 + rank_in_list)`, the same k = 60 as the notebook.
5. Take the top `k` cases. For each, `score` shown to users = the **dense cosine** of its best chunk (0–1, meaningful), and `snippet` = the first 300 characters of that chunk.
6. `sections` = the case's `sections_all`.

`search_sections(text, k)` = dense search on `law_sections` only (the notebook showed BM25 lowers statute accuracy from 63.0% to 50.9%).

**Agent prompt:**

```text
Implement ai/nyaya_ai/retrieval.py per the pasted playbook A5. load(): create the Qdrant client,
SentenceTransformer('sohamdas01/bge-m3-ilpcsr', device='cpu') with max_seq_length 512, and
fastembed SparseTextEmbedding('Qdrant/bm25'); load once. search_cases(text, k=5): run dense,
bm25 and (if nyaya_ai.ids.find_section_ids(text) is non-empty) a filtered dense search whose
filter is FieldCondition('sections_all', MatchAny(any=expanded ids via nyaya_ai.mapping));
limit 100 each, with_payload; collapse each list to unique case_id keeping best rank; fuse with
RRF k=60 in Python; return top k dicts with keys case_id, title, year, date, outcome, score
(dense cosine of the best chunk, rounded to 2 decimals; compute it if the case came only from
bm25), snippet (first 300 chars), sections (sections_all). search_sections(text, k=5): dense
search on law_sections returning section_id, title, score. Use a ThreadPoolExecutor for the
parallel searches. Tests with a mocked QdrantClient.
```

**Done when:**

- 20 queries from the IL-PCSR test set (the facts text) return relevant judgments; compare a few by eye.
- "IPC 302 land dispute stabbing" and "BNS 103 land dispute stabbing" return mostly the same cases (F6).
- Each call takes under 1.5 s on your laptop CPU.

---

## A6. Section prediction (day 5)

**Goal:** `predict_sections(text, top_n)` that reproduces the notebook's ensemble.

**Files in `sohamdas01/inlegalbert-lsi-ipc`:**

- model + tokenizer
- `lsi_config.json`: `labels` (e.g. `"IPC 302"`), `thresholds` (per label, InLegalBERT alone), `head_tokens` (256), `max_len` (512), `ipc_to_bns` (keyed by raw label, e.g. `"302"` → `"BNS 103(1)"`; some values start with `"check:"`)
- `tfidf_ensemble.joblib`: `vectorizer`, `classifier` (OneVsRest LR), `weight_tfidf` (0.7), `thresholds` (ensemble, per label)

**Exact inference recipe (must match training):**

1. Text = the first 1,500 words of the input.
2. Tokenise **without special tokens**. If longer than 510 tokens, keep the first 256 and the last 254.
3. Add `[CLS]` and `[SEP]` by hand; attention mask of ones.
4. `p_bert = sigmoid(model(**inputs).logits)` (CPU, `torch.no_grad()`, `torch.set_num_threads(2)`).
5. `p_tfidf = classifier.predict_proba(vectorizer.transform([text]))`.
6. `p = weight_tfidf * p_tfidf + (1 - weight_tfidf) * p_bert`.
7. `above_threshold = p >= ensemble_threshold[label]`.
8. Sort by `p`, take `top_n`. Always include every above-threshold label, even beyond `top_n` (max 8).

**Output conversion:**

- `ipc` = `"IPC-" + raw label` (e.g. `IPC-302`).
- `bns` = the converted `ipc_to_bns` value (`"BNS 103(1)"` → `BNS-103(1)`). If the value starts with `check:` or the label is in `CHECK_FIRST`, set `bns = null` and `note = "May be another Act's section"`. If the mapping says deleted, `bns = null` and `note = "Deleted in BNS"`.
- `title` = from `all_sections.jsonl` for the IPC ID (fallback: the subject from the mapping CSV).

`CHECK_FIRST = {"2","3","4","5","13","155","156","161","164","173","190","200","228","313","320","389","437","438","482"}`

**Agent prompt:**

```text
Implement ai/nyaya_ai/lsi.py per the pasted playbook A6 exactly (head+tail tokenisation 256+254
without special tokens, manual [CLS]/[SEP], sigmoid, TF-IDF predict_proba, weighted ensemble with
weight_tfidf and the ensemble thresholds from tfidf_ensemble.joblib). load() downloads the repo
sohamdas01/inlegalbert-lsi-ipc with huggingface_hub.snapshot_download and loads everything once on
CPU. predict(text, top_n=5) returns dicts with keys ipc, bns, title, score, above_threshold, note
as in the pasted contract, applying the CHECK_FIRST and deleted rules. Add a unit test that
checks head+tail produces exactly 512 ids for a long text and that output keys match the mock.
```

**Done when:**

- For 20 IL-TUR test cases (take them from the notebook run), the top-3 predictions match the notebook's ensemble output.
- One call takes under 1.5 s on a laptop CPU.

---

## A7. Router (day 6)

**Goal:** fast, deterministic routing with no model.

```text
lookup  if  len(words) <= 12
        and find_section_ids(query) returns 1–2 IDs
        and the query matches  ^(what is|what's|explain|define|show|meaning of|text of)?\s*(section|sec\.?|s\.|article|art\.?)?\s*...
        or the query is just an ID ("IPC 420", "Article 21", "BNS 103")
research otherwise
```

**Lookup path (no LLM):**

1. Normalise the ID; get the section from `sections.py`.
2. Get its equivalents from `mapping.py`.
3. Build `answer` from a template, e.g. `"IPC 420 (Cheating and dishonestly inducing delivery of property) has been replaced by BNS 318(4) [S1]."`. For BNS → IPC: `"BNS 103(1) (Punishment for murder) replaced IPC 302 [S1]."`. For a deleted section: `"IPC 124A has no direct BNS equivalent; the closest provision is BNS 152 [S1]."` (use `change_summary` when available). For the Constitution: `"Article 21: Protection of life and personal liberty [S1]."`
4. `citations` = the equivalent (or the section itself); `related_sections` = both sections, score 1.0.

**Done when:** 20 lookup questions and 20 research questions you write are all routed correctly, and the golden-set `statute_lookup`, `ipc_to_bns` and `bns_to_ipc` questions all go to lookup.

---

## A8. Answer writer (days 6–7)

**Goal:** a short, cited, grounded answer.

**How:**

1. Build the context block (Appendix B): top 5 cases as `[C1]…[C5]` (title, year, outcome, best chunk up to 1,200 characters); top sections as `[S1]…[Sn]` (predicted sections above threshold + top 3 related sections; each with ID, title and the first 600 characters of text, both IPC and BNS forms).
2. Send the system + user prompt from Appendix B to the LLM.
3. Settings: temperature 0.2, max output ~400 tokens, timeout 20 s, one retry on 429/5xx after 2 s.
4. On final failure, return `answer = null` and add warning `"The answer could not be generated; showing search results only."`. Never fail the whole request because of the LLM.

**Provider wrapper:**

```python
def complete(system: str, user: str) -> str:
    if cfg.LLM_PROVIDER == "gemini":
        from google import genai
        client = genai.Client(api_key=cfg.LLM_API_KEY)
        r = client.models.generate_content(model=cfg.LLM_MODEL, contents=user,
              config={"system_instruction": system, "temperature": 0.2, "max_output_tokens": 400})
        return r.text
    if cfg.LLM_PROVIDER == "groq":
        from groq import Groq
        r = Groq(api_key=cfg.LLM_API_KEY).chat.completions.create(model=cfg.LLM_MODEL, temperature=0.2,
              max_tokens=400, messages=[{"role": "system", "content": system}, {"role": "user", "content": user}])
        return r.choices[0].message.content
    raise ValueError("Unknown LLM_PROVIDER")
```

Check the provider's current SDK docs when you implement this; method names change between versions.

**Done when:** 10 sample research answers are under 250 words, cite only references present in the context, and mention both IPC and BNS numbers.

---

## A9. Validator (day 7)

**Goal:** no unverified citation is ever shown as verified (F8). Full algorithm in Appendix C.

**Done when:** these planted tests pass:

| Input answer contains | Expected |
|---|---|
| `[C9]` (not in context) | Marker removed; warning added |
| "IPC 999" written in the text | Flagged `verified: false`; warning added |
| `[S1]` pointing to `BNS-103(1)` | `verified: true` |
| A case ID not in Qdrant | `verified: false` |
| No markers at all | Answer kept; warning "The answer did not cite sources." |

---

## A10. Put it together (day 8)

```python
def answer_query(query: str, top_k_cases: int = 5) -> dict:
    query = clean(query)
    if router.route(query) == "lookup":
        return lookup.answer(query)          # A7
    with ThreadPoolExecutor(3) as ex:
        f_cases = ex.submit(retrieval.search_cases, query, top_k_cases)
        f_pred  = ex.submit(lsi.predict, query, 5)
        f_secs  = ex.submit(retrieval.search_sections, query, 5)
    cases, predicted, related = f_cases.result(), f_pred.result(), f_secs.result()
    context = writer.build_context(cases, predicted, related)
    answer, warnings = writer.write(query, context)        # may be None
    answer, citations, more = validator.check(answer, context)
    return {"route": "research", "answer": answer, "citations": citations,
            "similar_cases": cases, "possible_sections": predicted,
            "related_sections": related, "warnings": warnings + more,
            "data_as_of": DATA_AS_OF}
```

- `load_models()` loads sections, mapping, the retrieval models, the LSI models and the Qdrant client, and reads `DATA_AS_OF` (max `date` in Qdrant, cached in a small `data/meta.json` written by the indexing scripts).
- Set `NYAYA_FAKE=0`. Tell the backend to set `USE_MOCK_AI=false`.

**Done when:** on the deployed backend, the 10 demo golden questions return full, contract-valid responses in under 10 s each.

---

## A11. Evaluation and the new-judgment update job (week 3)

### Golden-set evaluation (`ai/eval/run_golden.py`)

Run all 101 questions against the **deployed** `/api/query` (also works against `answer_query()` locally). Record per category:

| Category | Metric |
|---|---|
| ipc_to_bns, ipc_to_bns_deleted, bns_to_ipc, statute_lookup | Section hit: every `expected_sections` base ID appears in `citations` or `related_sections` |
| similar_case_ilpcsr, similar_case_aila | Recall@5 over `expected_cases` (map IDs where possible; else report "not mappable") |
| insufficient_evidence | Pass if the answer says the material is insufficient and has no unverified citations |
| sql_stats | Compare the expected number with `/api/stats` (run with the backend member) |
| All | Route correctness, share of verified citations, latency (mean, p95) |

Output: `ai/eval/results.csv` (one row per question) and `ai/eval/summary.md` (tables for the report). Mark the rows the team hand-verified (`verification = human`).

### Retrieval check on IL-PCSR (optional but strong for the report)

Run `search_cases` on 100 IL-PCSR test queries. Note that IL-PCSR candidates are not our 2,533 judgments, so this only checks the pipeline runs and looks sensible; the accuracy numbers stay the ones from the fine-tuning notebook.

### Update job (`ai/scripts/add_new_judgments.py`)

1. Read the new metadata/PDFs.
2. Skip `source_id`s already in `case_ids.csv`.
3. Run A3 steps on the rest (new IDs continue the numbering).
4. Embed and upsert (A4) only those chunks.
5. Append to `paragraphs.jsonl`; tell the backend to re-run `build_duckdb.py --append`.
6. Update `data/meta.json` → `data_as_of`.

Demo it with 3–5 judgments held back from the initial index.

**Done when:** `summary.md` is in the report, and the update job adds held-back judgments that then appear in search.

---

## Appendix A: `ids.py` specification

```python
LAWS = ["IPC", "CrPC", "IEA", "BNS", "BNSS", "BSA", "Constitution"]

def normalize_law(s: str) -> str | None: ...
def normalize_section_id(s: str) -> str | None: ...    # one ID or None
def find_section_ids(text: str) -> list[str]: ...      # all IDs in order of appearance, de-duplicated
def base_id(sid: str) -> str: ...                      # "BNS-103(1)" -> "BNS-103"
def display(sid: str) -> str: ...                      # "BNS-103(1)" -> "BNS 103(1)"; "Constitution-21" -> "Article 21"
```

**Law aliases** (case-insensitive, dots optional). Match the longest alias first so `BNSS` is not read as `BNS`:

| Code | Aliases |
|---|---|
| IPC | IPC, I.P.C., Indian Penal Code, Penal Code |
| CrPC | CrPC, Cr.P.C., Code of Criminal Procedure, Criminal Procedure Code |
| IEA | IEA, Evidence Act, Indian Evidence Act |
| BNS | BNS, Bharatiya Nyaya Sanhita |
| BNSS | BNSS, Bharatiya Nagarik Suraksha Sanhita |
| BSA | BSA, Bharatiya Sakshya Adhiniyam |
| Constitution | Article, Art., Constitution |

**Section number pattern:** `\d{1,3}[A-Z]{0,2}(\(\d+\))?` (e.g. `302`, `498A`, `120B`, `103(1)`).

**Required test cases** (input → output of `find_section_ids`):

| Input | Output |
|---|---|
| `IPC 302` | `["IPC-302"]` |
| `Section 302 IPC` | `["IPC-302"]` |
| `u/s 302/34 IPC` | `["IPC-302", "IPC-34"]` |
| `Sections 302 and 34 of the Indian Penal Code` | `["IPC-302", "IPC-34"]` |
| `Section 302 read with Section 34 IPC` | `["IPC-302", "IPC-34"]` |
| `S. 498A IPC` | `["IPC-498A"]` |
| `section 438 Cr.P.C.` | `["CrPC-438"]` |
| `BNS 103(1)` | `["BNS-103(1)"]` |
| `Section 480 BNSS` | `["BNSS-480"]` |
| `Article 21` / `Art. 21 of the Constitution` | `["Constitution-21"]` |
| `Section 65B of the Evidence Act` | `["IEA-65B"]` |
| `302 IPC and 103 BNS` | `["IPC-302", "BNS-103"]` |
| `the appellant was 34 years old` | `[]` |
| `Section 5 of the Limitation Act` | `[]` (unknown law: ignore) |

`normalize_section_id` must also accept the ID forms: `IPC-302`, `ipc-302`, `IPC302`, `ipc 302`.

---

## Appendix B: answer writer prompt

**System prompt:**

```text
You are NyayaSetu, a research assistant for Indian lawyers. You write short, factual research
notes in plain English.

Rules:
1. Use ONLY the numbered context below. Do not use outside knowledge about cases or sections.
2. Every sentence that states a legal point or describes a case must end with one or more
   references like [S1] or [C2]. Use only references that appear in the context.
3. When you mention a criminal-law section, give both the old and new numbers if the context has
   them, e.g. "BNS 103(1) (formerly IPC 302)".
4. If the context does not answer the question, say exactly: "The indexed judgments and sections
   do not clearly answer this." and stop.
5. Do not give legal advice, predictions about a specific person's case, or probabilities.
6. At most 200 words. No headings, no bullet lists, no disclaimer (the app adds one).
```

**User prompt template:**

```text
Question:
{query}

Context – sections:
[S1] {display_id} ({other_law_display}) – {title}
{text_excerpt}
[S2] ...

Context – Supreme Court judgments:
[C1] {title} ({year}) – outcome: {outcome}
{chunk_excerpt}
[C2] ...

Write the research note now.
```

---

## Appendix C: validator algorithm

```text
input: answer (str or None), context (dict ref -> {type, id, title})
if answer is None: return None, [], []

markers = all regex matches of \[(S|C)\d+\]
citations = []
for each distinct marker m in order of first appearance:
    if m not in context:
        remove every occurrence of m from answer
        warnings += f"Removed a reference ({m}) that was not in the sources."
        continue
    item = context[m]
    if item.type == "section": verified = base_id(item.id) in SECTIONS
    if item.type == "case":    verified = case_exists(item.id)   # payload lookup, cached
    citations += {ref, type, id, title, verified}

for each sid in find_section_ids(answer) not covered by a cited section (compare base IDs, both laws):
    if base_id(sid) not in SECTIONS:
        warnings += f"{display(sid)} could not be verified."
        citations += {ref: None, type: "section", id: sid, title: None, verified: False}

if no markers and answer is not the "do not clearly answer" sentence:
    warnings += "The answer did not cite sources."

clean answer: collapse double spaces, fix " ." left by removed markers
return answer, citations, warnings
```

Mapped equivalents count as covered: if `[S1]` is `BNS-103(1)` and the text says "formerly IPC 302", IPC 302 is covered.

---

## Appendix D: performance budget (2 vCPU server)

| Stage | Target |
|---|---|
| Route + lookup | < 0.2 s |
| Query embedding (dense + sparse) | < 0.6 s |
| Qdrant searches (parallel) | < 0.8 s |
| Section prediction | < 1.5 s (in parallel with retrieval) |
| LLM answer | 2–5 s |
| Validation | < 0.2 s |
| **Total research** | **< 10 s** |

Tips:

- `torch.set_num_threads(2)`; load every model once in `load_models()`.
- Warm up each model with one dummy call at the end of `load_models()`; the first call is always slow.
- Cache `case_exists` and section lookups in memory.
- Log the time of each stage (`logging.info`) so the backend can report it.

---

## Appendix E: troubleshooting

| Problem | Cause | Fix |
|---|---|---|
| Qdrant upload fails with out-of-memory | Free tier RAM | Check `on_disk=True`, `on_disk_payload=True` and int8 quantization; upload in smaller batches |
| Colab disconnects during embedding | Session limit | The checkpoint file resumes from the last batch |
| Results ignore the section the user named | Transition list not used | Check `find_section_ids` on the query; check payload index on `sections_all` |
| LSI predictions differ from the notebook | Different tokenisation or text cut | Re-check the 1,500-word cut, head+tail, manual CLS/SEP, sigmoid, ensemble thresholds (not the BERT-only ones) |
| LLM cites [C7] when only 5 cases | Model ignoring rules | Validator removes it; lower temperature; repeat rule 2 at the end of the user prompt |
| LLM 429 errors | Free-tier rate limit | Backend cache; one retry; no-answer fallback |
| First request takes 30 s | Models loading lazily | Load and warm up in `load_models()` at server start |
| `BNSS` parsed as `BNS` | Alias order | Longest alias first in the regex alternation |
