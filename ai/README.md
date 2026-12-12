# nyaya_ai

The AI module of NyayaSetu, as a Python package that the FastAPI backend imports. It will find similar Supreme Court judgments, predict IPC sections with their BNS equivalents, and write an answer with checked citations.

**Owner:** AI (Soham) · **Playbook:** [docs/01_AI_PLAYBOOK.md](../docs/01_AI_PLAYBOOK.md) · **Return shapes:** [contracts/api_contract.md](../contracts/api_contract.md)

**Status (A1):** the four public functions return mock data. Section ID parsing (`ids.py`) and routing (`router.py`) are real.

## Install

Needs Python 3.10 or newer (the team uses 3.11).

```bash
cd ai
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -e ".[dev]"
```

- The backend installs it with `pip install -e ../ai`. Keep the `-e`: the package reads `contracts/mocks/` from the repo.
- The heavy libraries (PyTorch, Qdrant and so on) are needed from step A3: `pip install -e ".[dev,ml]"`.

## Test

```bash
pytest -q
ruff check .
```

## Public functions

```python
from nyaya_ai import load_models, answer_query, predict_sections, search_cases

load_models()                             # call once when the server starts
answer_query("What is IPC 420?")          # /api/query response, without query_id and latency_ms
predict_sections("Accused stabbed...")    # items shaped like possible_sections
search_cases("Accused stabbed...")        # items shaped like similar_cases
```

The backend can also use the section ID helpers:

```python
from nyaya_ai.ids import normalize_section_id, find_section_ids, base_id, display

normalize_section_id("ipc 302")                    # "IPC-302", or None
find_section_ids("convicted u/s 302 and 34 IPC")   # ["IPC-302", "IPC-34"]
base_id("BNS-103(1)")                              # "BNS-103"
display("Constitution-21")                         # "Article 21"
```

## NYAYA_FAKE

Set it as an environment variable or in the `.env` file in the repo root.

| Value | Behaviour |
|---|---|
| `1` (default) | Returns the responses in `contracts/mocks/`. Needs no models, data or keys. |
| anything else | Uses the real pipeline. Until A5–A10 are done, it raises `NotImplementedError`. |

In fake mode, short questions about one or two sections ("What is IPC 420?") get the lookup mock, and everything else gets the research mock. `answer_query` ignores `top_k_cases` in fake mode.

## Next steps

- **A3 chunking:** split the judgments into chunks and tag the sections they cite.
- **A4 indexing:** embed the chunks and upload them to Qdrant.
