# frontend/

**Owners:** Frontend A + Frontend B
**Stack:** React 18, Vite, TypeScript (strict), Tailwind CSS
**Playbook:** [docs/03_FRONTEND_PLAYBOOK.md](../docs/03_FRONTEND_PLAYBOOK.md)

## What goes here

The NyayaSetu web app: search, results, sections and IPC↔BNS converter, case detail, statistics, history and about pages. It talks to the backend only through `src/api/client.ts`, and can run on the mock responses in `contracts/mocks/`.

## First steps

1. **FA1: app shell and API layer (Frontend A, goes first).** Create the Vite project, all routes, the layout shell, API types and API client with mock mode. Merge it so Frontend B has a running app to build in.
2. **FB1: design system (Frontend B).** Build the theme and shared components in `src/components/`.

Notes for FA1:

- This folder already contains this README, so `npm create vite` will say it is not empty. Choose "Ignore files and continue".
- Check that `package.json` has React 18; the newest Vite template may install a later version.
- Put the `VITE_*` values in `frontend/.env.local` (git-ignored).
