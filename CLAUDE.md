# FizyoPlan — Project rules

<!-- Team project: the shared working rules are in the "General rules" section of this file. Target <200 lines.
     Team setup and flow: README.md, CONTRIBUTING.md. Roadmap: docs/PLAN.md. -->

## General rules (whole team)

- **Language:** Talk to the user in Turkish and explain a term the first time it appears. Text the end user sees is
  Turkish. Report an error with its exact location: `[env.ts:12](src/config/env.ts#L12) — explanation`.
- **Starting:** Say what you will do in 2-3 sentences, list the files you will touch and write no code before approval.
  More than 5 files or unclear behaviour: give a short plan first.
- **Testing:** Untested work does not reach `main`. Before saying "done", run the gates, read the output and show proof
  (command + last lines or a screenshot); report a red check with its output. A temporary (verification) test is deleted
  when the work is done.
- **Debugging:** Read "Known issues" first, find the root cause, try one hypothesis at a time.
- **UI:** Follow the approved design and the design tokens; no hard-coded colours or sizes. No stock purple→blue
  gradients, neon, emoji, robot/sparkle icons or default fonts. On a changed page: 375px and desktop, no console errors,
  loading/empty/error states.
- **Database:** Even locally no `DROP`, `TRUNCATE`, or `UPDATE`/`DELETE` without `WHERE`. Before writing data by hand,
  show the SQL and the number of affected rows. An applied migration is never edited; a change is a new migration.
- **Red lines:** `.env*`, passwords, keys and `secrets/` are never committed and their contents are never printed. Look
  inside a file before deleting or overwriting it. Before an irreversible command, say in one line: what is done, on
  which target, what breaks if it goes wrong. A new package/dependency or stack change is asked of Fehmi first.
- **Git:** One-line commit `type: subject` (`feat fix refactor style docs chore test`); add files by name (no
  `git add -A`). No `--force`, no throwing away committed work with `git reset --hard`, no pushing to someone else's
  branch. Flow below.

## Project

- A web app that builds a safe, personalised exercise plan from age, height, weight, activity level and pain region
  (lower back, neck, shoulder, knee). A TÜBİTAK 2209-A project; timeline March–July 2027, prototype June 2027.
- **Health app:** It does not diagnose. No plan is generated for a risky or unassessable user; they are referred to a
  specialist. Suggestions come only from specialist-approved exercises and never reach the user without the clinical filter.
- Team: Şule Nur Gül, Melisa Şakır, Fehmi Can Günay, Sümeyra Ötken; advisor Prof. Dr. Ozan Artun.
  Repo owner and CODEOWNER: **Fehmi**.
- Board: `docs/PLAN.md` (read "Where We Left Off" at the start of a session; update the checklist when work is done).
  Architecture and screens: `docs/DESIGN.md`. API: `server/API.md`. Source form: `docs/2209a-project-form.pdf`.

## Stack (do not change)

Server Node 22 + Express + TypeScript + Sequelize + MySQL 8.4 + JWT/bcrypt + zod ·
Web React 19 + TypeScript + Vite + React Query · Docker Compose (mysql + server + web behind nginx).
The AI provider is not chosen yet: it sits behind the `AiProvider` interface and is rule-based for now.

## Folders

`server/` API · `web/` React app (user screens + admin panel) · `docs/` plan, design, project form · `docker/` MySQL init.

## Language (inside the code)

Code is English: names, comments, test names, logs, docs. Text the end user sees is Turkish, and so are the API error
messages (`ApiError` messages, zod messages), because the web app shows them to the user. Turkish URL paths
(`/giris`, `/anket`, `/yonlendirme`…) and stored codes (`akut_bel_fitigi`…) stay as they are.

## Git flow (through PRs)

1. Branch `fehmi/<short-english-topic>` from an up-to-date `main`; commit a verified piece and push it to the branch
   (without asking).
2. When a package is done, open a PR with `gh pr create --base main`; fill in `.github/pull_request_template.md`.
   A clinical threshold/rule change (`server/src/config/clinical.ts`) is called out separately in the PR description.
3. No merge before `gh pr checks` is green. If Fehmi says "tamam": `gh pr merge --squash --admin` (only squash is enabled
   in the repo; the PR title becomes the one-line `type: subject`). `--admin` is needed because a PR author cannot
   approve their own PR. After the merge GitHub deletes the branch (repo setting); locally `git switch main && git pull --ff-only`.
- `main` is protected (13 November 2026): PR required, two CI checks green (`Server (typecheck + tests)`,
  `Web (build + lint)`), CODEOWNER (Fehmi) approval for a teammate's PR, linear history, force push and deletion off.
  The protection settings are not changed without asking Fehmi. Renaming a CI job breaks the required check: the
  protection must be updated with it.
- A teammate's PR is not merged without Fehmi's explicit approval; nobody pushes to their branch.

## Commands

| Where | Command | What it does |
|---|---|---|
| root | `docker compose up -d mysql` | Database only (`127.0.0.1:3308`) |
| root | `docker compose up -d --build` | Whole app, http://localhost:8080 |
| `server/` | `npm run dev` | API, http://localhost:4000/api |
| `server/` | `npm run db:seed` | Regions + sample exercises (+ admin) |
| `server/` | `npx vitest run tests/unit/riskService.test.ts` | One test file |
| `web/` | `npm run dev` | http://localhost:5173 (`/api` → 4000) |

**Gates** (same as CI): server `npm run typecheck` + `npx tsc -p tests --noEmit` + `npm test` (MySQL must be running,
separate `fizyoplan_test` database) · web `npm run build` + `npm run lint` · check the changed page in the browser
(including the light/dark/high-contrast themes).

## Rules (not derivable from the code)

- Health data (pain, conditions, profile) is never written to logs or error messages.
- Clinical thresholds live only in `server/src/config/clinical.ts` (pain ≥ 7, difficulty ≥ 9 → plan suspended;
  age 18–75). The values are drafts; they will be updated with specialist/advisor approval. No hard-coded thresholds in
  code; a threshold change is asked of Fehmi.
- A new exercise starts unapproved; it becomes visible to users after specialist approval.
- When the API changes, `server/API.md` is updated. Request validation uses the zod schemas in `server/src/validators/`.
- Colours and sizes live in the design tokens in `web/src/styles/`; accessibility preferences (high contrast) must
  not break.

## Critical tests

`server/tests/` (vitest + supertest). The places that are expensive when they break:
- Risk assessment: no plan for a risky user (`riskService`).
- Clinical filter: an unapproved or region-mismatched exercise never enters a plan (`clinicalFilter`).
- The plan is suspended when the feedback threshold is crossed (`feedback`).
- Permissions: a user cannot see another user's profile or plan; admin/specialist routes require a role (`auth`, `admin`).

A test expectation is never changed just to make a test pass; if a clinical rule changed, Fehmi approves.

## Known issues

- Port clash → FizyoPlan's port is not changed (the team shares the same `.env.example`); if needed, change only
  `DB_PORT` in your local `.env` (root and server must match).
- After pulling the `backend/`→`server/`, `frontend/`→`web/` rename, untracked files stay in the old folders: move your
  `backend/.env` to `server/.env` by hand and run `npm install` in `server/` and `web/`.
- On Windows `git mv` of a folder fails with "Permission denied" while VS Code has the repo open (it holds the folders)
  → close VS Code and run the command from a separate terminal.
