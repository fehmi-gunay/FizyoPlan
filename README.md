# FizyoPlan – Physiotherapy Exercise Planning System

A web app that builds a **safe, personalised** daily/weekly exercise plan from the user's age, height, weight, activity level and pain region (lower back, neck, shoulder, knee). A TÜBİTAK 2209-A project.

> The app does not diagnose and does not replace an examination. No plan is generated for a risky user; they are referred to a specialist.

## Quick start (whole system with Docker)
Requires: [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/fehmi-gunay/FizyoPlan.git
cd FizyoPlan
cp .env.example .env          # change the passwords and JWT_SECRET
docker compose up -d --build
```
- App: **http://localhost:8080**
- Admin: `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`
- Stop: `docker compose down` (data is kept) · Also delete the database: `docker compose down -v`

## Development (live reload while editing code)
Requires: Node.js 22+, Docker Desktop.

```bash
docker compose up -d mysql            # database only (localhost:3308)

cd server
npm install
cp .env.example .env                  # DB_* values must match the root .env
npm run db:seed                       # regions + sample exercises (+ admin)
npm run dev                           # http://localhost:4000/api
npm test                              # 158 tests (separate fizyoplan_test database)

cd ../web                             # separate terminal
npm install
npm run dev                           # http://localhost:5173  (/api → localhost:4000)
```
> If server/web are running in Docker, `npm run dev` does not clash with them (Docker ports: 8080 and 4001), but they share the same database.

## Project structure
```
FizyoPlan/
├─ docker-compose.yml        # mysql + server + web (project name: fizyoplan)
├─ .env.example              # Docker settings template (.env is not committed)
├─ docker/mysql/             # MySQL first-start scripts (test database)
├─ server/                   # Node.js + Express + TypeScript API
│  ├─ src/
│  │  ├─ config/             # env validation, database, clinical thresholds (clinical.ts)
│  │  ├─ models/             # Sequelize models (User, HealthProfile, Exercise, Plan, AuditLog…)
│  │  ├─ routes/ → controllers/ → services/   # layers: HTTP ↔ business logic
│  │  ├─ services/           # risk, plan generation, clinical filter, AI provider, feedback, admin, audit
│  │  ├─ middlewares/        # auth (JWT + role), validation, error handler
│  │  └─ validators/         # zod schemas
│  ├─ seeders/               # regions, sample exercises, admin account
│  ├─ tests/                 # vitest + supertest (unit + integration)
│  ├─ API.md                 # all endpoints, responses, error codes
│  └─ Dockerfile
├─ web/                      # React 19 + TypeScript (Vite)
│  ├─ src/
│  │  ├─ api/                # fetch client, typed endpoints, React Query keys
│  │  ├─ context/            # session, accessibility preferences
│  │  ├─ components/         # shared + domain components (plans, survey, admin)
│  │  ├─ pages/              # pages (admin/ = admin panel)
│  │  └─ styles/             # design tokens (light/dark/high contrast)
│  ├─ nginx.conf             # in Docker: static files + /api → server
│  └─ Dockerfile
├─ docs/
│  ├─ PLAN.md                # roadmap, stages, "Where We Left Off"
│  ├─ DESIGN.md              # architecture, flows, screen design
│  └─ 2209a-project-form.pdf # TÜBİTAK 2209-A project form (source)
├─ .github/                  # CI (automated tests), CODEOWNERS, PR template
└─ CONTRIBUTING.md           # branch and Pull Request flow
```

## How it works
```
Browser → nginx (8080) ─┬─ static React app
                        └─ /api → Express API (4000) → MySQL 8.4
```
Plan generation: **survey → risk assessment** (specialist referral if risky) **→ suitable approved exercises → suggestion generator** (rule-based for now, AI later) **→ schema check → clinical filter → draft plan → user approval**. If pain ≥ 7 or difficulty ≥ 9 is reported after an exercise, the plan is **suspended**.

## Teamwork
`main` is protected; everyone works on their own branch and opens a Pull Request. Details: [CONTRIBUTING.md](CONTRIBUTING.md).

## Team
Şule Nur Gül, Melisa Şakır, Fehmi Can Günay, Sümeyra Ötken · Advisor: Prof. Dr. Ozan Artun
