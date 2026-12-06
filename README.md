# FizyoPlan

A web app that gives adults with lower back, neck, shoulder or knee complaints a safe, personalised 4-week exercise
plan: risk screening first, then exercises picked only from a specialist-approved library and checked against
clinical rules. Free, no ads; it does not diagnose or replace an examination.

## Status
Stage 7 — development (work plan in [docs/PLAN.md](docs/PLAN.md)). The skeleton is in place: an empty API with a
health check, an empty web app and the Docker setup. The October 2026 prototype is kept as the tag
`prototype-2026-10`. TÜBİTAK 2209-A project, prototype and usability (SUS) test in June 2027.
Live site: none yet.

## Features (first release)
- Health survey and risk screening; a risky user gets a referral instead of a plan
- An AI-assisted 4-week plan, only from approved exercises, every suggestion checked by clinical rules
- Animated exercise videos, done marks with pain and difficulty, automatic pause when they get too high
- Progress view, in-app usability survey (SUS)
- Expert and admin panels: exercise library and approval, clinical rules, anonymised plan review, statistics
- Light, dark and high-contrast themes, adjustable font size, from phone to desktop

Full scope: [docs/KAPSAM.md](docs/KAPSAM.md)

## Requirements
- **To use:** a current Chrome, Firefox, Safari or Edge, from phone to desktop.
- **To develop:** Node.js 26+, Docker Desktop, Git.

## Getting started
```powershell
git clone https://github.com/fehmi-gunay/FizyoPlan.git
cd FizyoPlan
copy .env.example .env          # fill in your own local passwords
docker compose up -d --build    # app: http://localhost:8080 · caught emails (Mailpit): http://localhost:8025
```
Development with live reload: `docker compose up -d mysql mailpit`, then `npm install` and `npm run dev` in
`server/` (http://localhost:4000/api) and in `web/` (http://localhost:5173). Checks and other commands:
[CLAUDE.md](CLAUDE.md) → "Commands".

## Layout
| Path | What |
|---|---|
| `server/` | API: Node, Express, Drizzle, MySQL; migrations in `server/drizzle/` |
| `web/` | React app (user pages, expert and admin panels); nginx config for Docker |
| `docker/` | MySQL first-start script (creates the test database) |
| `docker-compose.yml` | Local stack: MySQL, Mailpit, server, web |
| `docs/` | Scope (`KAPSAM.md`), work plan (`PLAN.md`), project form |
| `design/` | Design language and approved screens (stage 6) |
| `.github/` | CI, CODEOWNERS, PR template |
| `CLAUDE.md` | Rules for Claude Code and other AI tools |

## Teamwork
`main` is protected: branch `<name>/<short-english-topic>` from an up-to-date `main`, commit small pieces, push your
branch and open a pull request with the template. CI must be green and Fehmi approves and merges. The full rules
(for people and AI tools) are in [CLAUDE.md](CLAUDE.md) → "Team rules" and "Team workflow".

## Docs
- [Scope](docs/KAPSAM.md) · [Work plan](docs/PLAN.md) · [Project documents](docs/sources/)

## Team
Şule Nur Gül, Melisa Şakır, Fehmi Can Günay, Sümeyra Ötken · Advisor: Prof. Dr. Ozan Artun

## License
Private project. All rights reserved.
