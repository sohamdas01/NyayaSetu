# backend/

**Owner:** Backend
**Stack:** Python 3.11, FastAPI, Pydantic v2
**Playbook:** [docs/02_BACKEND_PLAYBOOK.md](../docs/02_BACKEND_PLAYBOOK.md)

## What goes here

The FastAPI app that serves every endpoint in [contracts/api_contract.md](../contracts/api_contract.md): queries, file upload, voice transcription, sections, cases, statistics, history and health. It calls the AI through the `nyaya_ai` package in `ai/`.

## First step

**B1: skeleton with mock routes, deployed.** Create the app so that every endpoint returns its mock from `contracts/mocks/`, validated by a Pydantic model, then deploy it to a Hugging Face Space. Both frontend members use this URL from day 2.

In B1 this README also becomes the Hugging Face Space card (playbook, Appendix C).
