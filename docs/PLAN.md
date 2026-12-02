# Project Plan – FizyoPlan (Physiotherapy Exercise Planning System)

> This file is the project roadmap. At the start of each session read "Where We Left Off", and at the end of the work update the checklist and that section.
> Source: `docs/2209a-project-form.pdf` (TÜBİTAK 2209-A). Design details: `docs/DESIGN.md`.

## 1. Project Summary
A web app that builds a **safe, personalised daily/weekly physiotherapy exercise plan** from the user's age, height, weight, daily activity level and pain region (lower back, neck, shoulder, knee). Every exercise has a video/text guide.

**Core safety principles (from the PDF):**
- The system does not diagnose and does not replace an examination.
- No plan is generated for a risky / unassessable user → specialist referral.
- The AI picks **only from the specialist-approved exercise library**; its output never reaches the user without passing the clinical rules.
- If the pain/difficulty reported after an exercise crosses the threshold, the plan is **suspended**.
- Target audience: 18 and over. Goal: at least 100 specialist-approved exercises. Success: SUS test (≥15 participants, t-test against 68).

**Timeline (PDF):** March 2027 – July 2027. Prototype target: June 2027.
**Team:** Şule Nur Gül, Melisa Şakır, Fehmi Can Günay, Sümeyra Ötken. Server + AI integration: Fehmi Can Günay, Sümeyra Ötken. Advisor: Prof. Dr. Ozan Artun.

## 2. Technology Decisions
| Layer | Choice |
|---|---|
| Web (frontend) | React + TypeScript (Vite) |
| Server (backend) | Node.js + Express + **TypeScript** |
| Database | MySQL 8.4 (in Docker), ORM: **Sequelize** |
| Runtime | Docker Compose (`fizyoplan`): mysql + server + web (nginx) |
| Team flow | GitHub, protected `main`, branch + Pull Request, CI (GitHub Actions) |
| Auth | JWT + bcrypt |
| Validation | zod |
| AI | Ready-made model/API, chosen **later**. Behind the `AiProvider` interface; rule-based fallback for now |

> Note: the PDF also mentions MongoDB; the decision is MySQL (the PDF summary says "MySQL or MongoDB").

## 3. Server Folder Structure
```
server/                   # docker-compose.yml lives in the repo root (mysql + server + web)
├─ package.json  tsconfig.json  .env.example  .gitignore
├─ src/
│  ├─ server.ts            # connect to DB + listen
│  ├─ app.ts               # express, cors, helmet, rate limit, routes, error handler
│  ├─ config/              # env.ts, database.ts
│  ├─ models/              # User, HealthProfile, BodyRegion, Exercise, ...
│  ├─ routes/  controllers/
│  ├─ services/            # riskService, aiService, clinicalFilter, planService, feedbackService
│  ├─ middlewares/         # auth, validate, errorHandler
│  ├─ validators/          # zod schemas
│  ├─ types/
│  └─ utils/               # ApiError, asyncHandler, logger
├─ seeders/                # regions + sample exercises
└─ tests/
```
Layer rule: **route → controller (HTTP) → service (business logic) → model (data)**. No business logic in controllers.

## 4. Data Model (summary)
- **User**(email, passwordHash, role: user|admin|physio)
- **HealthProfile**(userId, birthDate, heightCm, weightKg, activityLevel, redFlags, conditions)
- **BodyRegion**(neck, shoulder, lower_back, knee) + the user's pain regions (M:N, severity)
- **Exercise**(title, description, videoUrl, difficulty, sets/reps/duration min-max, approved, approvedBy); ExerciseRegion (M:N); ExerciseContraindication
- **Plan**(userId, type: daily|weekly, status: active|suspended|…); **PlanItem**(planId, exerciseId, day, sets, reps, duration)
- **SessionFeedback**(planItemId, pain 0-10, difficulty)

## 5. Plan Generation Flow (PDF Figure 1)
1. The survey is validated →
2. Risk assessment: if risky/unassessable, **no plan, specialist referral** →
3. Approved exercise IDs that fit the region are selected →
4. The suggestion generator (AI; rule-based for now) proposes JSON →
5. Schema check (error/timeout → no plan is saved) →
6. Clinical validation (Equation 1): in the library, empty contraindication overlap, sets/reps/duration within limits →
7. If no suggestion fits, "plan could not be created"; otherwise the plan is saved →
8. User approval → active plan → after an exercise, if pain `a ≥ θa` or difficulty `z ≥ θz`, **plan suspended** (Equation 2).
Thresholds (θa, θz) and limits will be set with a physiotherapist → kept in `config`.

## 6. Stages / Checklist
- [x] **Stage 1 – Skeleton:** `server/` TS setup, docker-compose (MySQL), `.env`, DB connection, `GET /api/health`
- [x] **Stage 2 – Models + seeder:** tables, relations, regions, sample exercises
- [x] **Stage 3 – Auth:** register/login, bcryptjs + JWT, auth and role middleware
- [x] **Stage 4 – Profile/survey + exercise library endpoints** (`approved` only)
- [x] **Stage 5 – Risk + clinicalFilter + rule-based plan generation** (full flow without AI)
- [x] **Stage 6 – Feedback + plan suspension**, daily/weekly plan listing
- [x] **Stage 7 – Tests, security hardening, API docs** (+ specialist/admin exercise management)
- [ ] **Stage 8 – Real AI integration** (behind `AiProvider`)
- [x] **Stage 9 – React + TS web app** (see `docs/DESIGN.md`) — first prototype works; desktop visual check done (2026-10-27)
- [ ] **Stage 9b – Design improvements + email:** font size setting only in Settings, forgot password (email code), sign-up notification email, Mailpit; mobile/theme check (details: `docs/DESIGN.md` §6)
- [ ] **Stage 10 – Video content, SUS test, final report**

## 7. Where We Left Off
- Status: **First prototype works, in Docker** — server (Stages 1-7) + web (Stage 9) + admin panel (login/activity logs). 158 server tests pass. All three containers `healthy`.
- 2026-10-27 visual check (Claude in Chrome, desktop): register → survey → create/approve plan → today's exercises works without errors. Fixed: web healthcheck (IPv6/localhost), survey question number alignment (commit `05b521c`).
- 2026-12-02: folders renamed to `server/` and `web/`; code comments, test names and logs translated to English; docs moved to `docs/` in English.
- Repo: https://github.com/fehmi-gunay/FizyoPlan (**public**). `main` is protected: the team opens branches and sends PRs, only the project owner approves and merges. CI on every PR (server tests + web build). Flow: `CONTRIBUTING.md`.
- Docker (root `docker-compose.yml`, project `fizyoplan`): `fizyoplan_mysql` (:3308), `fizyoplan_server` (:4001, seed + DB_SYNC on start), `fizyoplan_web` (nginx, **http://localhost:8080**). Settings in the root `.env` (template `.env.example`).
- Development: `docker compose up -d mysql` → `server: npm run dev` (:4000) + `web: npm run dev` (:5173). The DB_* values in `server/.env` match the root `.env`.
- Admin: `admin@fizyo.local` (password: root `.env` → `SEED_ADMIN_PASSWORD`).
- Browsing the database: DBeaver / MySQL Workbench → `127.0.0.1:3308`, user `fizyoplan`, password: root `.env` → `DB_PASSWORD`.
- Team: teammates to be added via GitHub → Settings → Collaborators (only the project owner so far).
- Open work: rest of the visual check (mobile, dark theme, high contrast, admin panel).
- Next: **Stage 9b** (`docs/DESIGN.md` §6) → Stage 8 (AI + animated videos, a model that filters per person and builds the program) → Stage 10.

## 8. Open Questions
- AI provider (which ready-made model/API?) – decided in Stage 8.
- Risk rules (red flag list), thresholds, set/rep limits – need physiotherapist/advisor approval.
- Exercise content and video production (target 100+) – specialist support; if not ready in time, images + text (PDF plan B).
- When an exercise is unapproved/edited, items in existing active plans are not affected — discuss with the specialist (suspend the plan?).
- New plan after suspension: the survey must be refilled; the specialist may also want a waiting period.
- Production: HTTPS (reverse proxy/certificate on the server), migrations instead of `DB_SYNC` in Docker.
- Email delivery service (live): Brevo / Resend / another SMTP? Mailpit is enough in development. Sender address/domain also to be decided.
- Data security: health data (KVKK, Turkish data protection law) – encryption, authorisation, cloud storage (PDF risk table).

## 9. Decision Log
| Date | Decision |
|---|---|
| 2026-10-27 | Server Node + Express + TypeScript, MySQL (Docker), Sequelize; web React + TS |
| 2026-10-27 | AI integration postponed; `AiProvider` interface + rule-based fallback |
| 2026-10-27 | Code in a private GitHub repo; commit + push at the end of each stage (restore point) |
| 2026-10-27 | A user has one active plan; when a new plan is approved the old one becomes `completed` |
| 2026-10-27 | A new plan after a suspended one only after the survey is refilled |
| 2026-10-27 | New/edited exercises start unapproved; physio/admin approves |
| 2026-10-27 | Admin panel + login/activity logs (KVKK: no health data in logs, a deleted account's email is anonymised) |
| 2026-10-27 | Web: Vite + React + TS, TanStack Query, RHF + zod, own CSS token system (instead of Bootstrap/Tailwind) |
| 2026-10-27 | Project name **FizyoPlan**; Docker Compose with mysql + server + web (modelled on the YapYaptır setup) |
| 2026-10-27 | Repo public; `main` protected (PR + project owner approval), CI required |
| 2026-10-27 | Risk: red flag, age >75, BMI outside 16-40, pain ≥8 → specialist referral (draft, awaiting specialist approval) |
| 2026-10-27 | Font size setting only in Profile → Settings; the A−/A+ in the top menu will be removed |
| 2026-10-27 | Password reset with a code sent by email; notification email after sign-up. Mailpit in development, live SMTP service chosen later |
| 2026-12-02 | Folders `server/` and `web/` (shared standard of the owner's projects); code comments, test names, logs and docs in English; user-facing text and API error messages stay Turkish |
