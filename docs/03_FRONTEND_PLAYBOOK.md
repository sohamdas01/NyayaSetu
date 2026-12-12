# NyayaSetu – Frontend Playbook (Frontend A + Frontend B)

> Read `00_GENERAL_PLAYBOOK.md` and `contracts/api_contract.md` first.
> Two people share `frontend/`. **Frontend A** owns the app shell, the API layer and the search journey. **Frontend B** owns the design system and every supporting page.

---

## Contents

- Context (paste this into your coding agent)
- Who owns what
- Setup
- Shared foundations: routes, folders, types, API client, mocks
- Frontend A: FA1–FA6
- Frontend B: FB1–FB7
- UI copy (exact text to use)
- States checklist (every page)
- Accessibility and responsive rules
- Deploying to Vercel
- Appendix A: `src/types/api.ts`
- Appendix B: `src/api/client.ts`
- Appendix C: citation parser and voice recorder
- Appendix D: troubleshooting

---

## Context (paste this into your coding agent)

```text
Project: NyayaSetu, an Indian legal research assistant (final-year B.Tech project).
Frontend: React 18 + Vite + TypeScript (strict) + Tailwind CSS + React Router + TanStack Query +
Axios + Recharts, in frontend/. The backend API is defined in contracts/api_contract.md; all
JSON keys are snake_case and TypeScript types in src/types/api.ts mirror it exactly. API calls go
only through src/api/client.ts; when VITE_USE_MOCKS === 'true' the client returns JSON from
src/mocks/ (copied from contracts/mocks) after a 600 ms delay. Errors arrive as
{"error": {"code", "message"}} and are thrown as ApiError(code, message, status).
Section IDs look like IPC-302, BNS-103(1), CrPC-438, Constitution-21; display them as
"IPC 302", "BNS 103(1)", "Article 21" using src/lib/ids.ts. Shared UI lives in src/components/;
pages in src/pages/<page>/. Every page must handle loading, empty and error states and work at
375 px width. Never change contracts/, backend/ or ai/.
```

---

## Who owns what

| Area | Frontend A | Frontend B |
|---|---|---|
| Project setup, routing, layout shell | ✔ | |
| `src/types/api.ts`, `src/api/client.ts`, mocks | ✔ | |
| Design system (`src/components/`), Tailwind theme | | ✔ |
| Home page `/` | | ✔ |
| Search page `/search` (text, file, voice) | ✔ | |
| Results page `/results/:queryId` | ✔ | |
| Sections search + converter `/sections`, `/sections/:id` | | ✔ |
| Case detail `/cases/:id` | | ✔ |
| Statistics `/stats` | | ✔ |
| History `/history` | | ✔ |
| Accuracy / About `/about` | | ✔ |
| Vercel deployment | ✔ | |

Both review each other's pull requests. Frontend B uses Frontend A's API client; Frontend A uses Frontend B's components.

---

## Setup

```bash
cd nyayasetu
npm create vite@latest frontend -- --template react-ts
cd frontend
npm i react-router-dom @tanstack/react-query axios recharts clsx
npm i -D tailwindcss @tailwindcss/vite prettier
```

Add the Tailwind Vite plugin in `vite.config.ts` and `@import "tailwindcss";` in `src/index.css` (Tailwind v4 style). If the team prefers Tailwind v3, follow its PostCSS setup instead; choose once on day 1.

`.env.local`:

```text
VITE_API_URL=http://localhost:8000
VITE_USE_MOCKS=true
```

Mocks are copied from `contracts/mocks/` into `src/mocks/` by a tiny script so Vite and Vercel never need files outside `frontend/`:

```js
// frontend/scripts/sync-mocks.mjs
import { cpSync } from "node:fs";
cpSync("../contracts/mocks", "src/mocks", { recursive: true });
console.log("mocks synced");
```

```json
// package.json scripts
"sync-mocks": "node scripts/sync-mocks.mjs",
"predev": "npm run sync-mocks",
"dev": "vite",
"build": "tsc -b && vite build"
```

Commit `src/mocks/` too, so the Vercel build works even if `contracts/` is outside its root.

---

## Shared foundations

### Routes

| Path | Page | Owner |
|---|---|---|
| `/` | Home | B |
| `/search` | Search (text, file, voice); accepts `?q=` to prefill | A |
| `/results/:queryId` | Results | A |
| `/sections` | Section search; accepts `?q=&law=` | B |
| `/sections/:id` | Section detail + IPC↔BNS converter | B |
| `/cases/:id` | Case detail; accepts `?highlight=` | B |
| `/stats` | Statistics dashboard; filters in the query string | B |
| `/history` | History | B |
| `/about` | Accuracy and about | B |
| `*` | Not found page | A |

### Folders

```text
frontend/src/
├── main.tsx, App.tsx, index.css
├── api/client.ts            # A
├── types/api.ts             # A (Appendix A)
├── lib/ids.ts               # A: display(), toId(), lawName()
├── lib/format.ts            # A: percent(), date()
├── mocks/                   # synced from contracts/mocks
├── components/              # B: design system
│   ├── layout/ (AppShell, NavBar, Footer)   # A builds the shell, B styles it
│   └── ui/ (Button, Card, Badge, SectionChip, OutcomeBadge, ConfidenceBar, Skeleton,
│            ErrorBanner, EmptyState, Disclaimer, PageHeader, Tooltip)
└── pages/
    ├── home/  search/  results/  sections/  cases/  stats/  history/  about/  notfound/
```

### Data fetching rules

- Use TanStack Query for every GET (`useQuery`) and for POSTs (`useMutation`).
- Query keys: `["section", id]`, `["sectionsSearch", q, law]`, `["case", id]`, `["stats", filters]`, `["history"]`, `["query", queryId]`.
- After `postQuery` succeeds, put the response in the cache under `["query", response.query_id]`, then navigate to `/results/:queryId`. The results page reads from the cache, and falls back to `GET /api/history/{query_id}` after a refresh.
- `staleTime: 5 minutes` for sections and cases (they never change), `0` for history.

### `src/lib/ids.ts`

```ts
export function display(id: string): string {
  if (id.startsWith("Constitution-")) return id.replace("Constitution-", "Article ").replace("Schedule_", "Schedule ");
  return id.replace("-", " ");            // "BNS-103(1)" -> "BNS 103(1)"
}
export function baseId(id: string): string { return id.replace(/\(.*\)$/, ""); }
export function toId(text: string): string { return text.trim().replace(/\s+/, "-"); }   // "IPC 302" -> "IPC-302"
export const LAWS = ["BNS", "BNSS", "BSA", "Constitution", "IPC", "CrPC", "IEA"] as const;
export const LAW_NAMES: Record<string, string> = {
  BNS: "Bharatiya Nyaya Sanhita", BNSS: "Bharatiya Nagarik Suraksha Sanhita", BSA: "Bharatiya Sakshya Adhiniyam",
  Constitution: "Constitution of India", IPC: "Indian Penal Code", CrPC: "Code of Criminal Procedure", IEA: "Indian Evidence Act",
};
```

---

## Frontend A

### FA1. App shell and API layer (day 1)

**Goal:** by the evening of day 1, Frontend B can build pages inside a running app.

**How:**

1. Vite project, Tailwind, React Router with all routes (placeholder pages for B's routes), TanStack Query provider.
2. `AppShell`: top nav (logo "NyayaSetu", links: Research, Sections, Statistics, History, About), main area, footer with the disclaimer.
3. `src/types/api.ts` (Appendix A) and `src/api/client.ts` (Appendix B) with mock mode.
4. `src/lib/ids.ts`, `src/lib/format.ts`.
5. Push; tell Frontend B.

**Agent prompt:**

```text
Scaffold the React app in frontend/ per the pasted playbook: Vite + React 18 + TypeScript strict
+ Tailwind + React Router + TanStack Query. Routes exactly as in the routes table (placeholder
pages for /, /sections, /sections/:id, /cases/:id, /stats, /history, /about, and a NotFound
page). AppShell with a top nav (NyayaSetu logo text; links Research=/search, Sections, Statistics,
History, About; mobile hamburger menu) and a footer showing the disclaimer text from the pasted
UI copy. Create src/types/api.ts and src/api/client.ts exactly as in the pasted Appendix A and B,
src/lib/ids.ts and src/lib/format.ts, and scripts/sync-mocks.mjs with the package.json scripts.
```

**Done when:** `npm run dev` shows the shell; every route renders; `getHealth()` returns the mock.

### FA2. Search page (days 2–3)

**Goal:** F1–F3 input side. The user can type, upload or speak, then edit and submit.

**Layout (top to bottom):**

1. Page header: "Describe your case".
2. Large textarea (min 8 rows), placeholder from UI copy, character counter `n / 5,000`.
3. Example chips (3): clicking fills the textarea.
4. Input row: **Upload file** button (and drag-and-drop over the textarea), **Record** button with a timer, **Research** primary button (disabled until 10+ characters).
5. Small note under the inputs: "PDF, DOCX or TXT up to 10 MB · Voice up to 2 minutes · English only".

**Behaviour:**

- **Upload:** check type and size in the browser first (same rules as the API). Call `uploadFile`. While waiting, show "Reading your file…". On success, put `text` in the textarea (replace if empty, otherwise ask "Replace current text?" with Replace / Append buttons). If `truncated`, show "Only the first 20,000 characters were kept." On error, show `error.message` under the input row.
- **Voice:** Appendix C recorder. States: idle → recording (red dot, timer, Stop button) → transcribing ("Transcribing…") → text inserted into the textarea. Stop automatically at 120 s. If the browser blocks the microphone, show "Microphone access is blocked. Allow it in your browser settings."
- **Submit:** `useMutation(postQuery)`. On success, cache and navigate. While pending, show the waiting component from FA4 on the same page.
- `?q=` prefills the textarea (used by B's "Find judgments citing either" button and by History "Run again").
- Keyboard: Ctrl/Cmd + Enter submits.

**Agent prompt:**

```text
Build src/pages/search/SearchPage.tsx per the pasted playbook FA2 and the API contract. Textarea
with counter (10-5,000 chars), 3 example chips (texts from the pasted UI copy), drag-and-drop and
button upload (client-side checks: pdf/docx/txt, 10 MB) calling uploadFile and handling
replace/append and truncated, a voice recorder using the pasted Appendix C useRecorder hook
calling transcribeAudio, and a Research button using useMutation(postQuery) that stores the
response in the query cache under ['query', query_id] and navigates to /results/:queryId. Prefill
from ?q=. Ctrl/Cmd+Enter submits. Show ApiError messages inline. Use components from
src/components/ui. Mobile-first layout.
```

**Done when:** all three inputs fill the textarea; every client and server error shows a clear message; mock submit navigates to the results page.

### FA3. Results page (days 3–5)

**Goal:** F1, F4, F5, F8 output side.

**Layout (desktop: two columns, 60/40; mobile: stacked in this order):**

Left column:

1. **Your question** (collapsed to 3 lines, "Show more").
2. **Answer card:**
   - Title "Research note" and a small "Lookup" or "Research" badge from `route`.
   - Answer text with citation markers rendered as small links (Appendix C parser). Hover/focus shows a tooltip: type, display ID or case title, and "Verified" ✔ or "Not verified" ⚠. Click: section → `/sections/:id`; case → `/cases/:id`.
   - `verified: false` citations: grey with a warning icon.
   - `answer === null`: show "A written answer is not available right now. The search results below are still valid."
   - `warnings[]`: yellow banner above the answer, one line each.
   - Footer: disclaimer + "Judgments indexed up to {data_as_of}" + "Answered in {latency_ms/1000} s".
   - Buttons: **Copy answer** (copies plain text with the citations listed at the end), **Print**.
3. **Similar judgments** (list of case cards): title (link), year, outcome badge, match `score` as a percentage, snippet (3 lines), section chips (show IPC and BNS IDs, max 4, "+n more").

Right column:

4. **Possible violations:**
   - Items with `above_threshold: true`: `SectionChip` "IPC 302 → BNS 103(1)" + title + `ConfidenceBar`.
   - Items with `above_threshold: false` under a lighter "Also consider" heading.
   - `bns === null` → show `note` ("May be another Act's section" / "Deleted in BNS").
   - Small help text: "Predicted by our fine-tuned model from the facts. Verify before relying on it."
5. **Related sections:** list of `related_sections` (display ID + title, link).

Empty states: lookup route → hide the similar-judgments and possible-violations blocks; research with no cases → "No similar judgments were found in the indexed Supreme Court judgments."

**Agent prompt:**

```text
Build src/pages/results/ResultsPage.tsx per the pasted playbook FA3 for the /api/query response
in the pasted contract. Read the response from the TanStack cache ['query', queryId], falling back
to getHistoryItem(queryId). Components: QuestionBlock, AnswerCard (use the pasted Appendix C
parseAnswer to render [Sn]/[Cn] markers as links with tooltips; unverified styling; null-answer
message; warnings banner; disclaimer, data_as_of and latency footer; Copy and Print buttons),
CaseCard list, PossibleViolations (above_threshold vs 'Also consider', bns null shows note),
RelatedSections. Two columns on desktop (60/40), stacked on mobile in the pasted order. Use the
shared ui components. Handle the lookup route by hiding the case and violation blocks.
```

**Done when:** both mocks (`query_research.json`, `query_lookup.json`) render fully; every citation link and chip opens the right page; refresh on the results page still works (history fallback).

### FA4. Waiting, empty and error states (day 5)

- **Waiting component** (research takes up to 10 s): a progress card that changes text every 2.5 s:
  1. "Understanding your question…"
  2. "Searching 2,533 Supreme Court judgments…"
  3. "Predicting applicable sections…"
  4. "Writing a cited research note…"
  5. "Checking every citation…"

  Plus skeleton cards in the results layout.
- **Errors:**
  - `AI_TIMEOUT` → "This is taking longer than usual." + **Try again** button (re-submits the same text).
  - `RATE_LIMITED` → "Too many requests. Please wait a minute."
  - Network error → "Can't reach the server. Check your connection." (the Space may be waking up: "The server may be starting up; try again in a minute.")
  - Anything else → the API `message`.
- Every page's loading state uses `Skeleton`, not spinners alone.

**Done when:** every state can be shown by toggling the mock client (add a dev-only `?mockError=AI_TIMEOUT` query parameter that makes the mock client throw that error).

### FA5. Switch to the real API (week 2)

1. Set `VITE_USE_MOCKS=false`, `VITE_API_URL` = the Space URL.
2. Run the 10 demo golden-set questions; check every block renders.
3. Any mismatch with the contract → tell the backend member at once; do not patch around it in the UI.
4. Test upload with 3 real PDFs (a judgment, an FIR copy, a DOCX) and voice on Chrome desktop and Android Chrome.

**Done when:** text, PDF, DOCX and voice queries all work on the live site.

### FA6. Polish and deploy (week 3)

- Copy answer, print stylesheet (`@media print`: hide nav, buttons; show full URLs of citations).
- Keyboard pass: tab order, visible focus, Escape closes tooltips.
- Deploy to Vercel (below) and share the URL.
- Screenshots for the report: search (desktop + mobile), waiting state, results (desktop + mobile), citation tooltip.

---

## Frontend B

### FB1. Design system (days 1–2)

**Goal:** one consistent look; Frontend A never writes their own buttons or chips.

**Theme (put in the Tailwind theme / CSS variables):**

| Token | Value | Use |
|---|---|---|
| Primary | Indigo 700 `#3730A3` | Buttons, links, active nav |
| Accent | Amber 600 `#D97706` | Warnings, "Not verified" |
| Success | Emerald 600 `#059669` | "Verified", "Appeal allowed" |
| Danger | Rose 600 `#E11D48` | Errors |
| Neutral | Slate scale | Text, borders, backgrounds |
| Font | Inter (UI), system serif for long legal text (section text, paragraphs) | |
| Radius | 8 px cards, 6 px buttons, full for chips | |

**Components (props in brackets):**

| Component | Notes |
|---|---|
| `Button` (`variant: primary \| secondary \| ghost`, `loading`, `icon`) | Loading shows a spinner and disables |
| `Card` (`title?`, `actions?`) | White, border, 16–24 px padding |
| `Badge` (`tone`) | Small label |
| `OutcomeBadge` (`outcome`) | Dismissed = slate, Allowed = emerald, Partly allowed = amber, Disposed of = indigo, Unknown = grey |
| `SectionChip` (`ipc`, `bns`, `title?`, `note?`, `onClick`) | Shows "IPC 302 → BNS 103(1)"; `bns` null shows the note in small text |
| `IdChip` (`id`) | Single section, e.g. "BNS 103(1)", links to the section page |
| `ConfidenceBar` (`score`) | 0–1 bar + percentage text; never colour-only |
| `Skeleton` (`lines`, `height`) | Pulse animation |
| `ErrorBanner` (`error: ApiError`, `onRetry?`) | Red border, message, optional Try again |
| `EmptyState` (`title`, `hint?`, `action?`) | Used on every page |
| `Disclaimer` | Fixed text from UI copy |
| `PageHeader` (`title`, `subtitle?`, `actions?`) | |
| `Tooltip` (`content`) | Keyboard accessible |

Build a dev-only `/dev/components` page that shows every component in every state, for review.

**Agent prompt:**

```text
In frontend/src/components/ui create the design system from the pasted playbook FB1 table with
the given theme tokens (Tailwind theme or CSS variables), fully typed props, accessible markup
(focus rings, aria-labels, tooltips usable by keyboard) and no external UI library. SectionChip
uses src/lib/ids.ts display(). Add a dev-only route /dev/components that renders every component
in every state. Style the AppShell nav and footer consistently.
```

**Done when:** Frontend A uses these in FA3; the components page shows every state.

### FB2. Section lookup and IPC↔BNS converter (days 2–4) — the USP

**`/sections` (search):**

- Header: "Sections and IPC ↔ BNS converter".
- Search box (debounced 300 ms) + law filter chips (All, BNS, BNSS, BSA, Constitution, IPC, CrPC, IEA). State in the URL (`?q=&law=`).
- Results list: display ID, title, "In force" or "Repealed" badge. Click → detail.
- Quick links before any search: "IPC 302", "IPC 420", "IPC 498A", "IPC 124A", "Article 21", "BNS 103".

**`/sections/:id` (detail, the converter):**

- Two columns (stacked on mobile):
  - **Left:** the requested section: law name, display ID, title, badge, full text (serif, preserve line breaks).
  - **Right:** "Equivalent in the new law" (or "in the old law" for a BNS/BNSS/BSA section). One card per equivalent: display ID, title, `change_type` badge (No change / Modified / Deleted / New in BNS), `note`. Click loads that section's full text in the card (fetch `getSection(equivalent)`).
- Deleted case (IPC 124A): right card says "No direct equivalent in BNS" + the note.
- No mapping (Constitution): hide the right column.
- Button: **Find judgments citing either** → `/search?q=<display ids of both>` (e.g. "Cases under IPC 302 / BNS 103(1)").
- Button: **Copy section text**.

**Agent prompt:**

```text
Build src/pages/sections/SectionsSearchPage.tsx and SectionDetailPage.tsx per the pasted
playbook FB2 using searchSections() and getSection() from src/api/client.ts and the shared
components. Search: debounced input, law filter chips, URL state (?q=&law=), quick links, result
list with in-force badge. Detail: two-column converter (stacked on mobile); right column lists
equivalents with change_type badges and loads each equivalent's full text on click; deleted and
no-mapping cases as described; 'Find judgments citing either' navigates to /search?q=...;
copy-text button; NOT_FOUND shows EmptyState with a link back to search.
```

**Done when:** `IPC-302`, `BNS-103`, `IPC-420`, `IPC-124A`, `Constitution-21` all display correctly on desktop and mobile.

### FB3. Case detail (days 4–5)

**`/cases/:id`:**

- Header: title, date, bench (comma-separated, hidden if empty), `OutcomeBadge`.
- "Sections cited": `IdChip`s for every ID in `sections` (IPC and BNS forms), linking to section pages.
- Paragraphs: numbered list (`no.` then text, serif). If `?highlight=` is present, find the paragraph containing that snippet (first 60 characters, case-insensitive), highlight it and scroll to it.
- "View official PDF" button if `source_url` is not null.
- Back link: "Back to results" (browser back) when coming from results.

Frontend A's case cards link with `?highlight=<first 60 chars of snippet>`.

**Done when:** the mock case renders; highlight scrolls to the right paragraph; unknown IDs show EmptyState.

### FB4. Statistics dashboard (days 5–7)

**`/stats`:**

- Filters (URL state): section (autocomplete with `searchSections`, shows display IDs), year from/to (2023–2025), outcome (select).
- Big number: "{total} judgments" matching the filters.
- Charts (Recharts, responsive containers):
  1. **Judgments per year:** bar chart, `getStats({...filters, group_by: "year"})`.
  2. **Outcomes:** horizontal bar chart, `group_by: "outcome"`.
  3. **Most cited sections (top 10):** horizontal bars, `group_by: "section"`; labels as display IDs; click a bar → sets the section filter.
- Each chart: title stating what it shows, value labels on bars, tooltip, `Skeleton` while loading, `EmptyState` when `total` is 0.
- Note under the charts: "Based on {total} Supreme Court judgments (2023–2025) indexed in NyayaSetu. A section filter also counts its IPC/BNS equivalent."

**Agent prompt:**

```text
Build src/pages/stats/StatsPage.tsx per the pasted playbook FB4 using getStats() and
searchSections() and Recharts. Filters in the URL query string; section autocomplete; three
charts from three getStats calls (group_by year, outcome, section with limit 10) with titles,
value labels, tooltips, responsive containers; clicking a section bar sets the section filter;
big total number; Skeleton and EmptyState handling; explanatory note. Mobile: filters collapse
into a 'Filters' drawer, charts full width.
```

**Done when:** changing any filter redraws within 1 s against the real API; numbers match `/api/stats` responses.

### FB5. History (day 7)

**`/history`:**

- Note at the top: "History is shared on this demo deployment. Do not enter confidential client details."
- List: query (2 lines), route badge, relative time ("5 min ago"), actions: **Open** (`/results/:queryId`), **Run again** (`/search?q=...`), **Delete** (confirm in-page, not a browser `confirm()`).
- EmptyState: "No research yet." + button to `/search`.

### FB6. Home and Accuracy pages (days 6–10)

**Home `/`:**

- Hero: "Research Indian criminal law across the old and new codes." Subtext: "Find similar Supreme Court judgments, likely IPC/BNS sections and verified citations from your case facts." Primary button **Start research** → `/search`; secondary **IPC ↔ BNS converter** → `/sections`.
- Three feature tiles: Similar judgments · Possible violations · IPC ↔ BNS converter.
- Strip: "2,533 Supreme Court judgments · 2,721 sections of 7 laws · Fine-tuned legal AI models".

**Accuracy `/about`:**

- What NyayaSetu is (2–3 sentences), data sources (table from the datasets report: name, source, use), and the two result tables:

| BGE-M3 (search), IL-PCSR test | Base | Fine-tuned |
|---|---|---|
| Statutes, Accuracy@10 | 38.8% | 63.0% |
| Statutes, MRR@10 | 0.199 | 0.365 |
| Precedents, Accuracy@10 | 24.0% | 36.7% |
| Precedents, MRR@10 | 0.117 | 0.175 |

| Section prediction, IL-TUR LSI test (13,019 cases) | Macro-F1 | Micro-F1 | Accuracy@3 |
|---|---|---|---|
| InLegalBERT, not fine-tuned | 0.007 | 0.038 | 10.7% |
| InLegalBERT v2 (fine-tuned) | 0.344 | 0.428 | 78.4% |
| TF-IDF + Logistic Regression | 0.399 | 0.494 | 83.5% |
| **Ensemble (used in NyayaSetu)** | **0.399** | **0.507** | **84.5%** |

- One-line meaning of each metric, limitations (Supreme Court only, English only, research aid), team names, credits (IL-TUR, IL-PCSR, InLegalBERT, BGE-M3, AWS Open Data), and the golden-set evaluation table once the AI member provides it.

### FB7. Responsive check and polish (week 3)

- Test every page at 375, 768 and 1280 px, in Chrome and one other browser.
- Same spacing, headings and empty states everywhere.
- Lighthouse accessibility score 90+ on Home, Search and Results.
- Screenshots for the report: Home, Sections search, Converter (IPC 302 and IPC 124A), Case, Stats, History, About (desktop + one mobile each).

---

## UI copy (use exactly)

| Where | Text |
|---|---|
| Disclaimer (footer, results) | Research aid, not legal advice. Verify with the official text. |
| Search placeholder | Describe the facts of the case: what happened, who was involved, what the police or court did… |
| Example chip 1 | The accused stabbed the victim during a land dispute; the victim died in hospital. Several co-accused were present. |
| Example chip 2 | My client sold a flat to two different buyers and took advance payment from both. |
| Example chip 3 | What is IPC 420 under the new law? |
| Data freshness | Judgments indexed up to {date} |
| No answer | A written answer is not available right now. The search results below are still valid. |
| Unverified citation tooltip | Not verified: this reference could not be matched to our records. |
| Prediction help | Predicted by our fine-tuned model from the facts. Verify before relying on it. |
| No similar cases | No similar judgments were found in the indexed Supreme Court judgments. |
| Scope note (About, Home) | NyayaSetu covers Supreme Court of India judgments from 2023 to 2025 and the IPC, CrPC, Evidence Act, BNS, BNSS, BSA and the Constitution. English only. |

---

## States checklist (every page)

- [ ] Loading: skeletons in the final layout
- [ ] Empty: `EmptyState` with a helpful action
- [ ] Error: `ErrorBanner` with the API message and Try again where it makes sense
- [ ] Not found (404 from API): `EmptyState` with a link back
- [ ] Works at 375 px; no horizontal scrolling
- [ ] Keyboard: everything reachable with Tab; visible focus
- [ ] Page `<title>` set (e.g. "IPC 302 → BNS 103(1) · NyayaSetu")

---

## Accessibility and responsive rules

- Colour is never the only signal: "Verified"/"Not verified" have icons and text; confidence bars show percentages.
- Text contrast at least 4.5:1.
- Buttons have text or `aria-label`; icons are `aria-hidden`.
- Tooltips open on focus as well as hover.
- Long legal text: serif, 16–17 px, line height 1.6, max width ~75 characters.
- Tables and charts scroll horizontally inside their card on small screens, never the whole page.

---

## Deploying to Vercel (Frontend A)

1. Vercel → New Project → import the GitHub repo → **Root directory: `frontend`**, framework Vite.
2. Environment variables: `VITE_API_URL` (Space URL, no trailing slash), `VITE_USE_MOCKS=false`.
3. Add `frontend/vercel.json` so deep links work:

```json
{ "rewrites": [ { "source": "/(.*)", "destination": "/index.html" } ] }
```

4. Give the Vercel URL to the backend member for `CORS_ORIGINS`.
5. Every merge to `main` redeploys automatically; pull requests get preview URLs (add those origins to CORS only if needed for testing).

---

## Appendix A: `src/types/api.ts`

```ts
export type Route = "research" | "lookup";
export type CitationType = "section" | "case";
export type Outcome = "Appeal allowed" | "Appeal dismissed" | "Partly allowed" | "Disposed of" | "Unknown";
export type ErrorCode = "INVALID_INPUT" | "NOT_FOUND" | "FILE_TOO_LARGE" | "UNSUPPORTED_TYPE" | "RATE_LIMITED" | "AI_TIMEOUT" | "INTERNAL";

export interface QueryRequest { query: string; top_k_cases?: number }

export interface Citation { ref: string | null; type: CitationType; id: string; title: string | null; verified: boolean }

export interface SimilarCase {
  case_id: string; title: string; year: number; date: string | null; outcome: Outcome;
  score: number; snippet: string; sections: string[];
}

export interface PossibleSection {
  ipc: string; bns: string | null; title: string; score: number; above_threshold: boolean; note: string | null;
}

export interface RelatedSection { section_id: string; title: string; score: number }

export interface QueryResponse {
  query_id: string; route: Route; answer: string | null; citations: Citation[];
  similar_cases: SimilarCase[]; possible_sections: PossibleSection[]; related_sections: RelatedSection[];
  warnings: string[]; data_as_of: string; latency_ms: number;
}

export interface UploadResponse {
  filename: string; file_type: "pdf" | "docx" | "txt"; pages: number | null;
  text: string; char_count: number; truncated: boolean;
}

export interface TranscribeResponse { text: string; duration_sec: number; language: "en" }

export interface Equivalent { section_id: string | null; title: string | null; change_type: string; note: string | null }

export interface Section {
  section_id: string; law: string; law_name: string; number: string; title: string; text: string;
  status: string; in_force: boolean; equivalents: Equivalent[];
}

export interface SectionSearchItem { section_id: string; law: string; number: string; title: string; in_force: boolean }
export interface SectionSearchResponse { results: SectionSearchItem[] }

export interface Paragraph { no: number; text: string }
export interface CaseDetail {
  case_id: string; source_id: string | null; title: string; date: string | null; year: number;
  bench: string[]; outcome: Outcome; sections: string[]; paragraphs: Paragraph[]; source_url: string | null;
}

export type GroupBy = "year" | "outcome" | "section";
export interface StatsFilters {
  section?: string | null; year_from?: number | null; year_to?: number | null; outcome?: Outcome | null;
  group_by?: GroupBy; limit?: number;
}
export interface StatsResponse {
  filters: { section: string | null; year_from: number | null; year_to: number | null; outcome: string | null };
  group_by: GroupBy; rows: { label: string; count: number }[]; total: number;
}

export interface HistoryItem { query_id: string; query: string; route: Route; created_at: string }
export interface HistoryResponse { items: HistoryItem[] }

export interface HealthResponse {
  status: "ok"; models_loaded: boolean; mock_ai: boolean; data_as_of: string;
  judgments_indexed: number; sections_loaded: number; version: string;
}

export interface ApiErrorBody { error: { code: ErrorCode; message: string } }
```

---

## Appendix B: `src/api/client.ts`

```ts
import axios, { AxiosError } from "axios";
import type * as T from "../types/api";
import queryResearch from "../mocks/query_research.json";
import queryLookup from "../mocks/query_lookup.json";
import uploadMock from "../mocks/upload.json";
import transcribeMock from "../mocks/transcribe.json";
import sectionMock from "../mocks/section.json";
import sectionsSearchMock from "../mocks/sections_search.json";
import caseMock from "../mocks/case.json";
import statsMock from "../mocks/stats.json";
import statsOutcomeMock from "../mocks/stats_by_outcome.json";
import statsSectionMock from "../mocks/stats_by_section.json";
import historyMock from "../mocks/history.json";
import healthMock from "../mocks/health.json";

export class ApiError extends Error {
  constructor(public code: T.ErrorCode | "NETWORK", message: string, public status: number) { super(message); }
}

const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === "true";
const http = axios.create({ baseURL: `${import.meta.env.VITE_API_URL}/api`, timeout: 40000 });

http.interceptors.response.use(
  (r) => r,
  (e: AxiosError<T.ApiErrorBody>) => {
    const body = e.response?.data?.error;
    if (body) throw new ApiError(body.code, body.message, e.response!.status);
    throw new ApiError("NETWORK", "Can't reach the server. It may be starting up; try again in a minute.", 0);
  },
);

function mock<R>(data: unknown, ms = 600): Promise<R> {
  const forced = new URLSearchParams(window.location.search).get("mockError");
  return new Promise((resolve, reject) =>
    setTimeout(() => (forced ? reject(new ApiError(forced as T.ErrorCode, `Mock ${forced}`, 500)) : resolve(structuredClone(data) as R)), ms));
}

const LOOKUP_RE = /^\s*(what is|explain|define)?\s*(section|sec\.?|article|art\.?)?\s*(ipc|bns|bnss|bsa|crpc|article)?\s*\d+/i;

export async function postQuery(body: T.QueryRequest): Promise<T.QueryResponse> {
  if (USE_MOCKS) {
    const isLookup = body.query.split(/\s+/).length <= 12 && LOOKUP_RE.test(body.query);
    return mock(isLookup ? queryLookup : queryResearch, isLookup ? 300 : 3000);
  }
  return (await http.post<T.QueryResponse>("/query", body)).data;
}

export async function uploadFile(file: File): Promise<T.UploadResponse> {
  if (USE_MOCKS) return mock({ ...uploadMock, filename: file.name });
  const fd = new FormData(); fd.append("file", file);
  return (await http.post<T.UploadResponse>("/upload", fd)).data;
}

export async function transcribeAudio(blob: Blob, filename = "recording.webm"): Promise<T.TranscribeResponse> {
  if (USE_MOCKS) return mock(transcribeMock, 1500);
  const fd = new FormData(); fd.append("audio", blob, filename);
  return (await http.post<T.TranscribeResponse>("/transcribe", fd)).data;
}

export async function getSection(id: string): Promise<T.Section> {
  if (USE_MOCKS) return mock(sectionMock, 300);
  return (await http.get<T.Section>(`/sections/${encodeURIComponent(id)}`)).data;
}

export async function searchSections(q: string, law?: string): Promise<T.SectionSearchResponse> {
  if (USE_MOCKS) return mock(sectionsSearchMock, 300);
  return (await http.get<T.SectionSearchResponse>("/sections/search", { params: { q, law } })).data;
}

export async function getCase(id: string): Promise<T.CaseDetail> {
  if (USE_MOCKS) return mock(caseMock, 400);
  return (await http.get<T.CaseDetail>(`/cases/${encodeURIComponent(id)}`)).data;
}

export async function getStats(f: T.StatsFilters): Promise<T.StatsResponse> {
  if (USE_MOCKS) return mock(f.group_by === "outcome" ? statsOutcomeMock : f.group_by === "section" ? statsSectionMock : statsMock, 400);
  return (await http.get<T.StatsResponse>("/stats", { params: f })).data;
}

export async function getHistory(): Promise<T.HistoryResponse> {
  if (USE_MOCKS) return mock(historyMock, 300);
  return (await http.get<T.HistoryResponse>("/history")).data;
}

export async function getHistoryItem(queryId: string): Promise<T.QueryResponse> {
  if (USE_MOCKS) return mock({ ...queryResearch, query_id: queryId }, 300);
  return (await http.get<T.QueryResponse>(`/history/${queryId}`)).data;
}

export async function deleteHistoryItem(queryId: string): Promise<void> {
  if (USE_MOCKS) return mock(undefined, 200);
  await http.delete(`/history/${queryId}`);
}

export async function getHealth(): Promise<T.HealthResponse> {
  if (USE_MOCKS) return mock(healthMock, 200);
  return (await http.get<T.HealthResponse>("/health")).data;
}
```

Notes:

- `encodeURIComponent` matters: `BNS-103(1)` contains brackets.
- `resolveJsonModule` must be on in `tsconfig` (Vite's template has it).
- Do not send `null` query parameters for stats; strip them before calling (`Object.fromEntries(Object.entries(f).filter(([, v]) => v != null))`).

---

## Appendix C: citation parser and voice recorder

### Parsing `[S1]` / `[C2]` markers

```tsx
import type { Citation } from "../types/api";

export type Part = { kind: "text"; text: string } | { kind: "cite"; ref: string; citation?: Citation };

export function parseAnswer(answer: string, citations: Citation[]): Part[] {
  const byRef = new Map(citations.filter((c) => c.ref).map((c) => [c.ref as string, c]));
  const parts: Part[] = [];
  const re = /\[([SC]\d+)\]/g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(answer))) {
    if (m.index > last) parts.push({ kind: "text", text: answer.slice(last, m.index) });
    parts.push({ kind: "cite", ref: m[1], citation: byRef.get(m[1]) });
    last = m.index + m[0].length;
  }
  if (last < answer.length) parts.push({ kind: "text", text: answer.slice(last) });
  return parts;
}
```

Render each `cite` part as a small superscript-style link `S1`/`C2`; a part with no `citation` renders as plain grey text (it should not happen after validation).

### Voice recorder hook

```tsx
import { useRef, useState } from "react";

export function useRecorder(maxSeconds = 120) {
  const [state, setState] = useState<"idle" | "recording" | "denied">("idle");
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<BlobPart[]>([]);
  const timer = useRef<number | undefined>(undefined);

  async function start(onDone: (blob: Blob) => void) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const r = new MediaRecorder(stream, { mimeType: type });
      chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        window.clearInterval(timer.current);
        setState("idle");
        onDone(new Blob(chunks.current, { type }));
      };
      r.start();
      rec.current = r; setSeconds(0); setState("recording");
      timer.current = window.setInterval(() => setSeconds((s) => {
        if (s + 1 >= maxSeconds) r.stop();
        return s + 1;
      }), 1000);
    } catch {
      setState("denied");
    }
  }

  function stop() { rec.current?.state === "recording" && rec.current.stop(); }
  return { state, seconds, start, stop };
}
```

Send the blob with the right file name: `transcribeAudio(blob, type === "audio/webm" ? "recording.webm" : "recording.m4a")`. Safari records `audio/mp4`; the backend accepts `.m4a`.

---

## Appendix D: troubleshooting

| Problem | Cause | Fix |
|---|---|---|
| CORS error in the console | Backend lacks your origin | Send the exact origin (e.g. `https://nyayasetu.vercel.app`) to the backend member |
| Refreshing `/sections/IPC-302` on Vercel gives 404 | No SPA rewrite | Add `vercel.json` rewrites |
| `BNS-103(1)` page 404s | Brackets not encoded | `encodeURIComponent` in the client |
| Mic does nothing on the deployed site | Needs HTTPS and permission | Vercel is HTTPS; check site permissions; show the "denied" message |
| Mock JSON import error | `src/mocks` missing | Run `npm run sync-mocks`; commit `src/mocks` |
| Charts overflow on mobile | Fixed widths | Use Recharts `ResponsiveContainer` and a min-height |
| Results page blank after refresh | Cache empty | Fallback to `getHistoryItem(queryId)` |
| First request after a while fails | Space waking up | Show the "server may be starting up" message with Try again |
