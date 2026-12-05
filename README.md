# FizyoPlan

A web app that gives adults with lower back, neck, shoulder or knee complaints a safe, personalised 4-week exercise
plan: risk screening first, then exercises picked only from a specialist-approved library and checked against
clinical rules. Free, no ads; it does not diagnose or replace an examination.

## Status
Stage 4 of 10 — project setup (restart). The October 2026 prototype is kept as the tag `prototype-2026-10`; the new
code starts in stage 5. TÜBİTAK 2209-A project, prototype and usability (SUS) test in June 2027.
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
- **To develop:** Node.js 22+, Docker Desktop, Git, and access to this private repo (ask Fehmi).

## Getting started
Available after the skeleton work package (stage 5). Planned:
```powershell
git clone https://github.com/fehmi-gunay/FizyoPlan.git
cd FizyoPlan
copy .env.example .env          # fill in your own local passwords
docker compose up -d --build    # http://localhost:8080
```
Development with live reload: `docker compose up -d mysql mailpit`, then `npm install` and `npm run dev` in
`server/` and in `web/`.

## Layout
| Path | What |
|---|---|
| `server/` | API: Node, Express, Drizzle, MySQL |
| `web/` | React app (user pages, expert and admin panels) |
| `docker/` | Local database setup |
| `docs/` | Scope (`KAPSAM.md`), work plan (`PLAN.md`), project form |
| `design/` | Design language and approved screens (stage 6) |
| `.github/` | CI, CODEOWNERS, PR template |
| `CLAUDE.md` | Rules for Claude Code and other AI tools |

## Teamwork
`main` is protected: branch `<name>/<short-english-topic>` from an up-to-date `main`, commit small pieces, push your
branch and open a pull request with the template. CI must be green and Fehmi approves and merges. The full rules
(for people and AI tools) are in [CLAUDE.md](CLAUDE.md) → "Team rules" and "Team workflow".

## Docs
- [Scope](docs/KAPSAM.md) · [Work plan](docs/PLAN.md) · [TÜBİTAK 2209-A form](docs/2209a-project-form.pdf)

## Team
Şule Nur Gül, Melisa Şakır, Fehmi Can Günay, Sümeyra Ötken · Advisor: Prof. Dr. Ozan Artun

## License
Private project. All rights reserved.
