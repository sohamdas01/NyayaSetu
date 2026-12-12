# ai/

**Owner:** AI (Soham)
**Stack:** Python package `nyaya_ai` (Python 3.11, sentence-transformers, transformers, Qdrant)
**Playbook:** [docs/01_AI_PLAYBOOK.md](../docs/01_AI_PLAYBOOK.md)

## What goes here

The `nyaya_ai` package that the backend imports: retrieval of similar judgments, IPC section prediction, query routing, answer writing and citation checking. Also the chunking, indexing and evaluation scripts.

## First steps

1. **A2: publish BGE-M3 to Hugging Face.** Push the fine-tuned model to `sohamdas01/bge-m3-ilpcsr` so it loads by name on any machine.
2. **A1: fake package + `ids.py`.** Create `nyaya_ai` with functions that return the mock responses, and write the real section ID parser in `ids.py`. The backend needs both on day 2.

Never commit model files or the IL-TUR / IL-PCSR datasets.
