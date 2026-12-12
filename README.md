# NyayaSetu

NyayaSetu is an Indian legal research assistant: describe a case by text, file or voice and get a cited answer.
It also returns similar Supreme Court judgments, likely IPC sections with their BNS equivalents, verified citations and statistics.
**What makes it different:** IPC↔BNS transition search, which connects the old and new criminal law in both directions.

Final-year B.Tech project.

## Team

| Member | Role | Folder |
|---|---|---|
| ___ | AI | [`ai/`](ai/) |
| ___ | Backend | [`backend/`](backend/) |
| ___ | Frontend A | [`frontend/`](frontend/) |
| ___ | Frontend B | [`frontend/`](frontend/) |

## Start here

1. Read [docs/00_GENERAL_PLAYBOOK.md](docs/00_GENERAL_PLAYBOOK.md).
2. Read your own playbook: [AI](docs/01_AI_PLAYBOOK.md), [Backend](docs/02_BACKEND_PLAYBOOK.md) or [Frontend](docs/03_FRONTEND_PLAYBOOK.md).
3. Download the shared data folder from the team Google Drive into `./data/`. It is git-ignored and must never be committed.
4. Copy `.env.example` to `.env` and fill in the values you need. Ask for keys one-to-one, never in the group chat.
5. Open the README in your folder and start your first step.

## Repository layout

```text
nyayasetu/
├── AGENTS.md            # rules for AI coding agents
├── README.md
├── .env.example         # copy to .env
├── .gitignore
├── contracts/           # API contract (source of truth) and mock responses
│   ├── api_contract.md
│   └── mocks/
├── docs/                # playbooks and architecture diagram
├── frontend/            # Frontend A + B
├── backend/             # Backend
├── ai/                  # AI
└── data/                # git-ignored; download from the team Google Drive
```

## Rules

- **`contracts/api_contract.md` is the source of truth.** Change it only after the team agrees, and update the matching mock in the same commit.
- **Never push to `main`.** Work on a `feature/<step>-<name>` branch and open a pull request with one reviewer.
- **Start commit messages with the step ID**, e.g. `B1: add mock routes`.
- **Never commit** `.env`, `data/`, model files, or the IL-TUR / IL-PCSR datasets.
- **AI coding agents must follow [AGENTS.md](AGENTS.md).**

## Git quick start

```bash
# once
git clone <repo-url>
cd nyayasetu

# for each step
git checkout main && git pull
git checkout -b feature/<step>-<name>      # e.g. feature/b1-skeleton

git add <files>
git commit -m "B1: add mock routes"
git push -u origin feature/<step>-<name>
```

Then open a pull request on GitHub and ask one teammate to review it.

## Run locally

These commands do not work yet. Each one starts working when its step is merged.

**AI** (added in A1)

```bash
cd ai
pip install -e ".[dev]"
pytest -q
```

**Backend** (added in B1; also needs A1 for `../ai`)

```bash
cd backend
pip install -r requirements.txt
pip install -e ../ai
uvicorn app.main:app --reload --port 8000     # http://localhost:8000/docs
```

**Frontend** (added in FA1)

```bash
cd frontend
npm install
npm run dev                                   # http://localhost:5173
```

## Links

- [Architecture diagram](docs/architecture.png)
- [API contract](contracts/api_contract.md)
