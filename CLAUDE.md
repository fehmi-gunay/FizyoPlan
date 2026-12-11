# FizyoPlan — Project rules

<!-- Only what cannot be read from the code goes here. Product rules live in docs/KAPSAM.md; this file points to
     them, it does not copy them. Gotchas: one line each, "symptom → cause → fix", only after it happened. -->

<!-- Team project: teammates do not have Fehmi's workspace rules (C:\dev\CLAUDE.md). "Team rules" and
     "Team workflow" carry the shared rules every person and every AI tool follows. -->
## Team rules (every person, every AI tool)
- Talk to the person in Turkish and explain a term the first time it appears. Code, comments, logs, commit
  messages and docs are English; text the end user sees is Turkish. Report an error as `[file.ts:12](path#L12) — why`.
- Starting a task: say what you will do in 2-3 sentences and list the files; write nothing before approval.
  More than 5 files or unclear behaviour: a short plan first. A new idea goes to `docs/PLAN.md`, not into code.
- Done means checked: run the checks in "Commands" and show the command with the last lines of its output; a red
  check is reported with its output. Business rules and bug fixes are test-first.
- Bugs: find the root cause before a fix, one hypothesis at a time; read "Gotchas" first.
- Secrets: never read, print or commit `.env*` (only `.env.example`), keys, tokens or passwords. When a secret is
  needed, ask its owner to put it in place.
- Data: no `DROP`, `TRUNCATE`, or `UPDATE`/`DELETE` without `WHERE`, even locally. Before a manual write show the
  SQL, the database and the expected row count. An applied migration is never edited. Tests use `fizyoplan_test`.
- Before deleting or overwriting a file, look inside it. Before an irreversible command say in one line: what, on
  which target, what breaks if it goes wrong.
- Design: a page is coded only after its design, or the panel pattern it uses, is approved in `design/`; a new
  colour or component goes into the design language first. No stock purple/neon gradients, robot or sparkle icons,
  emoji as icons.
- Ask Fehmi first: a new package or stack change, a clinical rule or threshold, a KAPSAM change, anything live
  (server, domain, live database, GitHub settings).

## Team workflow
- One work package = one branch `<name>/<short-english-topic>` from an up-to-date `main`.
- Commits: one line `type: subject` (`feat fix refactor style docs chore test`), no body, no `Co-Authored-By`; add
  files by name. Never `--force`, `git reset --hard`, `git clean`, `git add -A` / `git add .`, push to someone
  else's branch or delete a remote branch.
- PR to `main` with the template; call out a clinical rule, threshold or KAPSAM change. Merge only when
  `gh pr checks` is green and Fehmi approved: `gh pr merge --squash --admin` (Fehmi). Then `git switch main` and
  `git pull --ff-only`.
- Autonomous mode (Fehmi's Claude sessions, stage 7 to release; Fehmi, 2026-12-09): Claude opens the PR and merges it
  itself with `gh pr merge --squash --admin` once `gh pr checks` is green and the review has no open critical or
  important finding; no "tamam" is waited for. Open points go to "Sona kalanlar" in `docs/PLAN.md`.
- `main` is protected: PR, two green CI checks, CODEOWNER approval, linear history. Renaming a CI job breaks the
  required check; Fehmi updates the protection with it.

## Project
- A responsive web app (TÜBİTAK 2209-A + graduation project): an adult with a lower back, neck, shoulder or knee
  complaint fills in a health survey; the system screens for risk, lets an AI pick exercises only from the
  specialist-approved library, checks them against clinical rules and gives a safe 4-week plan with animated videos.
  It does not diagnose; health data stays on our server; the AI never sees identity data.
- Product rules (K-1…K-28), screen codes (LA AU TD SV PL EX PR ST SU XP AD GE) and decisions: `docs/KAPSAM.md`.
  Source documents (proposal, requirements spec, 2209-A form, preliminary design; Turkish): `docs/sources/`.
  Timeline March–July 2027; prototype and SUS test June 2027.
- Team: Şule Nur Gül, Melisa Şakır, Fehmi Can Günay, Sümeyra Ötken; advisor Prof. Dr. Ozan Artun.
  Fehmi owns the repo, `main`, GitHub settings, the server, the database and the domain, and is the CODEOWNER.

## Stack (do not change)
- Server (`server/`): Node + TypeScript + Express — the documents and the team know it. `helmet` for security headers.
- MySQL — KAPSAM § 2 exception. Drizzle with drizzle-kit migrations — typed schema and generated, reviewable
  migrations (Fehmi's usual stack; the prototype's Sequelize had no migrations).
- Own JWT + bcrypt sign-in — email/password accounts and reset codes (K-1, K-23, K-24), health data stays on our
  server (KAPSAM § 8), so no Firebase. `express-rate-limit` in memory for K-27 (one server, no Redis).
- zod validates every request. nodemailer for email; Mailpit catches mail locally (KAPSAM § 5).
- Exercise videos (`video/`, a dev tool, not part of the app): Three.js poses a CC0 Quaternius base character by code
  (one plain mannequin colour), puppeteer-core drives the local Chrome frame by frame, ffmpeg (installed with winget)
  encodes a silent looping H.264 MP4 — free, one consistent look, a specialist's correction is a number in code
  (Fehmi, 2026-12-11). The app serves the files itself from `/videolar/` (no outside host, KVKK).
- AI: behind an `AiProvider` interface; Anthropic Claude Haiku 5.5 (`claude-haiku-5-5`) through the official
  `@anthropic-ai/sdk` — cheapest and fastest Claude model for a short structured answer (Fehmi, 2026-12-11, KAPSAM § 2);
  the key `ANTHROPIC_API_KEY` is Fehmi's. Tests use the fake provider, never the real API.
- Web (`web/`): React + Vite + TypeScript single-page app, React Router, TanStack Query (loading, error and retry
  states, GE-1), react-hook-form + zod.
- Styling: the design language as CSS custom properties (tokens) + CSS Modules; `react-aria-components` for keyboard
  and screen-reader behaviour (İG-16), we draw the look. No Bootstrap, Tailwind or component kit.
- Tests: vitest (+ supertest on the server). Lint: ESLint. No realtime (no Socket.io, no Redis).
- Local: Docker Compose with MySQL, Mailpit, server and web (nginx serves the app and proxies `/api`).
  Live: the same Compose setup on one server behind HTTPS (KAPSAM § 2 "Hosting"); none yet.

## Commands
<!-- Verified in İP-04 (2026-12-06): Node 26.12, npm 11.20, Docker Compose 5.6. -->
- Settings: the root `.env` (template `.env.example`) feeds Docker Compose and `npm run dev` in `server/`.
- Database and mail only: `docker compose up -d mysql mailpit` · whole app: `docker compose up -d --build` →
  http://localhost:8080 · caught emails (Mailpit): http://localhost:8025 · stop: `docker compose down`
- Server (`server/`): `npm run dev` (http://localhost:4000/api/health) · `npm run db:generate` (migration from
  the schema into `server/drizzle/`) · `npm run db:migrate` (development database; Docker runs it before the
  server starts) · `npm run build` (production build into `dist/`) · `npm run db:seed` (admin + expert from the
  `SEED_*` settings; runs only with `SEED_CONFIRM=yes` given for that run, refuses "change-me" passwords, never
  changes an existing account; the new accounts must change their password at first sign-in) ·
  `npm run db:seed-content` (draft chronic-condition and red-flag lists and clinical rules, "uzman onayı bekliyor";
  needs `SEED_CONFIRM=yes`, `SEED_EXPERT_EMAIL` and the expert account from `db:seed`; the ~20 sample exercises,
  marked test content and never moved live, only with `SEED_TEST_EXERCISES=yes`; prints the target database first,
  adds only, a second run writes nothing)
- AI (İP-28): `AI_PROVIDER` (`fake` default | `anthropic`), `AI_MODEL` (default `claude-haiku-5-5`), `ANTHROPIC_API_KEY`
  (Fehmi's, only for `anthropic`); `DEPLOY_ENV` (`local` default | `live`): only `live` refuses `fake` and requires
  `AI_PROVIDER=anthropic` plus the key at startup. Tests (`NODE_ENV=test`) always use `fake`; the local Docker app uses
  `fake` unless chosen otherwise — Claude never switches on the real provider by itself.
- AI trial (İP-27, by hand with Fehmi, real API, costs money): in `server/`, `npm run ai:trial` (key in the root `.env`,
  seeded dev database; prints the target database first, saves nothing, prints latency / tokens / USD / K-8 drops per
  profile and totals)
- Mail: `SMTP_HOST` (default 127.0.0.1), `SMTP_PORT` (1025), `MAIL_FROM`; `npm run dev` sends to Mailpit on
  127.0.0.1:1025, the Docker server uses `SMTP_HOST=mailpit`
- Web (`web/`): `npm run dev` (http://localhost:5173, `/api` → 4000)
  · mock mode without a server: `VITE_API_MOCK=1 npm run dev` (PowerShell: `$env:VITE_API_MOCK='1'; npm run dev`),
  role with `?mockRole=user|expert|admin|none` (kept in localStorage `fizyoplan.mockRole`); never in a production
  build (`npm run build` runs `scripts/check-no-mock.mjs`)
- Parallel work (İP-43b): a page package edits only its own `web/src/pages/<area>/routes.tsx`, `strings/<area>.ts`,
  `api/<area>.ts` and `api/mocks/<area>.ts`; admin-slot routes use full addresses
- Checks (same as CI): server `npm run typecheck` · `npm run lint` · `npm run build` · `npm test` (MySQL running,
  uses `<DB_NAME>_test`) · web `npm run lint` · `npm run build` (includes the type check)
- `npm test` takes a MySQL named lock (`fizyoplan_test_suite`) for the whole run, so runs from parallel worktrees
  wait for each other (one line "waiting for another test run to finish…", up to 20 min)
  · then it drops every table of `<DB_NAME>_test` and migrates from empty (İP-49): nothing survives between runs
- One test (in `server/`): `npx vitest run tests/<file> -t "<test name>"` · every server test needs MySQL and the
  root `.env`: `npm test` migrates `<DB_NAME>_test` itself before the suite (`tests/helpers/global-setup.ts`)
- Browser check without a dev server: `docker compose up -d --build`, then http://localhost:8080 at 375 px and
  desktop width

## Decisions (do not change without Fehmi)
- Session: the JWT lives in an `httpOnly`, `Secure`, `SameSite=Strict` cookie, never in `localStorage`. The web and
  the API share one origin (`/api` behind nginx and the Vite proxy), so there is no CORS.
- Turkish UI text lives only in `web/src/strings/`. The API returns `ERR_` codes and field names, never Turkish
  text; the web turns them into messages. Exception: specialist content (exercise texts, clinical-list labels, rule
  descriptions) lives in the database and the API returns it as is (Fehmi, 2026-12-07). Second exception: email texts the
  server sends live in `server/src/mail/texts/<area>.ts` (lead decision, 2026-12-10, on "Sona kalanlar"). Code comments cite rules as `KAPSAM § <n> K-<n>`.
- Clinical lists and thresholds are data (`ClinicalRule`, K-18), never constants in code. Risk, candidate list,
  clinical filter, suspension, reassessment and SUS math (K-4…K-8, K-13, K-14, K-21) are pure functions, apart from
  Express and the database, so they can be unit-tested. They live in `server/src/domain/clinical/` (exported from its
  `index.ts`, no imports from outside the folder), tests in `server/tests/clinical/`; "now" is always a parameter.
- Health data never reaches logs, error messages or the error log (K-26). `role`, `status`, `userId`, `approved`
  and version fields are never read from a request body (K-2). Dates are stored in UTC; day boundaries use
  `Europe/Istanbul` (K-10).
- Error answer: `{ "code": "ERR_…", "fields"?: { "<dot.path>": "required" | "invalid" | "too_small" | "too_big" } }`
  plus `"conflict"?: { currentVersion, savedBy: { displayName } | null, savedAt }` only with ERR_VERSION_CONFLICT
  (409, K-16; `AppError` carries it)
  with the HTTP status from `server/src/errors/codes.ts`; never a message or stack. Only 5xx errors go to the logger
  and `ErrorLog` (operation = method + route pattern, code, time). The logger writes only allowlisted fields.
- Routers are mounted with `mountRouter()` (`server/src/middleware/mount-router.ts`), never `app.use(path, router)`,
  so `ErrorLog` gets the full route pattern. `trust proxy` is 1 (nginx); the API port is never published.
- Ports: MySQL `127.0.0.1:3308`, API 4000, web 5173, Docker app 8080, Mailpit SMTP 1025 and web 8025. Change a port only in your own `.env`.
- The October 2026 prototype is the tag `prototype-2026-10`: reference only, nothing is copied without review.
- No live server yet: merging into `main` deploys nothing. Deploying, the domain and the live database are Fehmi's.

## Workflow
- Board: `docs/PLAN.md` (stage 5). One work package = one branch.
- A rule changes or is added: `docs/KAPSAM.md` first (Fehmi approves), then the code.
- Done for this project = the checks are green, plus: the page matches its KAPSAM screen code and the approved
  design; it was opened at 375 px and on desktop in Chrome and one more browser from KAPSAM § 2, in the light, dark
  and high-contrast themes, with loading, empty and error states, no console errors and full keyboard use; every 🧪
  rule it touches has a passing test.

## Critical tests
Only where a mistake is expensive (an unsafe exercise, leaked health data, a wrong study result), on the server,
no permanent page tests:
- The 🧪 rules in KAPSAM: access (K-1, K-2, K-23, K-24), plan safety (K-3…K-9, K-11), doing the plan (K-12…K-14,
  K-17), content and anonymity (K-16, K-19), SUS math (K-21), deletion (K-22), no health data in logs (K-26).
- Before a release, every new migration runs on a copy of the live schema with rows in it.
A test expectation is never changed just to make it pass; a changed clinical rule needs Fehmi.

## Gotchas
- Every protected route uses `requireAuth` (it enforces the forced password change); `requireSession` is only for
  `/auth/me`, `/auth/password` and sign-out — using it elsewhere bypasses the gate (İP-34a).
- secret-guard blocks quoted password-like literals in written files → test credentials carry the `fake` marker
  (e.g. `'fake-Pass-123'`) and temporary passwords come from an injectable generator, never parsed from email text.
- `drizzle` skips a migration whose journal `when` is older than the newest applied row → a branch applied its
  migration to the dev DB before merging, then another migration landed first → apply your migration to the dev
  DB only after it is in `main` (the lead does it); if it already happened, keep the SQL and the old `when` when
  renumbering.
- Random `npm test` failures (`ER_ROW_IS_REFERENCED_2` / `ER_NO_REFERENCED_ROW_2`, 401/500 in auth tests) → another
  worktree ran tests on the shared `fizyoplan_test` at the same time → a branch without the İP-48 lock does not wait;
  merge `main` and rerun.
- Two parallel branches each generate a migration → numbers and the drizzle journal clash → one migration per
  package; the branch merged later merges `main`, deletes its own unmerged migration and runs `npm run db:generate`
  again (an applied migration on `main` is never regenerated).
- Server parallel work (İP-43a): a package writes only its own `server/src/<area>/router.ts`, `errors/codes/<area>.ts`
  and `db/schema/<area>.ts`; `routes.ts` only lists the areas. The survey router is mounted at `/api`: never a
  path-less `router.use(...)` there (it would answer every unknown `/api` route), put auth on each route.
- `git mv` of a folder fails with "Permission denied" on Windows → VS Code holds the folders open → close VS Code
  and run it from a separate terminal.
- npm installs TypeScript 7, then `eslint` fails → typescript-eslint supports TypeScript < 6.1 → keep
  `typescript ~6.0.x` in `server/` and `web/` until typescript-eslint supports 7.
- The local Docker app runs a production build (`NODE_ENV=production`) → "production" never means live → the live
  server sets `DEPLOY_ENV=live` (then the fake AI is refused and the key is required).
- Database queries fail with `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` → MySQL 8.4 `caching_sha2_password` without TLS
  and mysql2 ≥ 3.26 refuses to fetch the server key → `allowPublicKeyRetrieval: true` in `server/src/db/client.ts`
  (MySQL is reachable only on 127.0.0.1 and the Compose network).
- `eslint` (react-refresh) fails on a file that exports a component and a constant/function → Fast Refresh needs
  component-only files → move the constant to its own module (e.g. `web/src/routes.ts`).