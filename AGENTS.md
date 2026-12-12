# AGENTS.md – rules for AI coding agents working on NyayaSetu

Put this file at the repository root. Claude Code, Cursor, Copilot and similar tools read it for context.

## Project

NyayaSetu is an Indian legal research assistant (final-year B.Tech project). A user describes a case by text, file or voice; the app returns a cited answer, similar Supreme Court judgments, likely IPC sections with their BNS equivalents, and verified citations.

## Layout and owners

| Folder | Owner | Stack |
|---|---|---|
| `contracts/` | Whole team | API contract + mock JSON. **Read-only for agents.** |
| `ai/` | AI member | Python 3.11 package `nyaya_ai`, Qdrant, sentence-transformers, transformers |
| `backend/` | Backend member | FastAPI, Pydantic v2, DuckDB, SQLAlchemy |
| `frontend/` | Frontend A + B | React 18, Vite, TypeScript strict, Tailwind, TanStack Query |
| `data/` | — | Local data, never committed |

Work only inside the folder of the person who asked you. Do not edit other folders.

## Hard rules

1. `contracts/api_contract.md` is the source of truth. Match field names exactly (`snake_case`). Never change it; if it seems wrong, stop and say so.
2. Errors always use `{"error": {"code": "...", "message": "..."}}` with the codes and HTTP statuses in the contract.
3. Section IDs: `<LAW>-<number>` with law codes `IPC`, `CrPC`, `IEA`, `BNS`, `BNSS`, `BSA`, `Constitution` (e.g. `IPC-302`, `BNS-103(1)`, `Constitution-21`). Case IDs: `SC-<year>-<n>`.
4. Configuration comes only from environment variables (see `.env.example`). Never hard-code keys, URLs or absolute paths.
5. Never commit `.env`, `data/`, model files, `*.duckdb`, `*.db`, or the IL-TUR / IL-PCSR research datasets.
6. Python: type hints on public functions, `pytest` tests for new code, `ruff` clean. TypeScript: strict mode, no `any` in API types.
7. Do not add a dependency without saying so in your summary.
8. Do not delete or weaken tests to make them pass.
9. Keep changes to the one step you were asked to do. Summarise what you changed and how to test it.

## Useful commands

```bash
# ai
cd ai && pip install -e ".[dev]" && pytest -q
# backend
cd backend && pip install -r requirements.txt && pip install -e ../ai && uvicorn app.main:app --reload --port 8000
cd backend && pytest -q
# frontend
cd frontend && npm install && npm run dev
cd frontend && npm run build
```

## Where to find details

- `docs/00_GENERAL_PLAYBOOK.md` – architecture, conventions, timeline
- `docs/01_AI_PLAYBOOK.md`, `docs/02_BACKEND_PLAYBOOK.md`, `docs/03_FRONTEND_PLAYBOOK.md` – step-by-step tasks with "Done when" checks
