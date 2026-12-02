# Design Plan – Physiotherapy Exercise Planning System

> System architecture, API draft and web (React + TypeScript) UI/UX design. Roadmap: `docs/PLAN.md`.

## 1. System Architecture
```mermaid
flowchart LR
  U[Browser] --> N[nginx - React build<br/>fizyoplan_web :8080]
  N -->|/api - REST/JSON + JWT| A[Express + TS API<br/>fizyoplan_server]
  A --> DB[(MySQL 8.4<br/>fizyoplan_mysql)]
  A --> AI{{AiProvider interface}}
  AI --> R[Rule-based fallback - now]
  AI --> X[Ready-made AI API - later]
  A -.->|SMTP - planned| M[Email<br/>development: Mailpit / live: SMTP service]
```

> Docker Compose project `fizyoplan`: three containers on the same `fizyoplan_net` network. In development only MySQL runs in Docker; server/web run with `npm run dev`.

## 2. Plan Generation and Safety Flow (PDF Figure 1)
```mermaid
flowchart TD
  A[Health survey] --> B[Field validation]
  B --> C{Risk assessment}
  C -- Risky / unassessable --> D[Specialist referral, no plan]
  C -- OK --> E[Approved exercise IDs + prompt template]
  E --> F[Suggestion generator AI / rule-based - JSON]
  F --> G{Schema check}
  G -- error / timeout --> H[Error message, no plan saved]
  G -- valid --> I{Clinical validation}
  I -- no suitable suggestion --> J[Plan could not be created]
  I -- suitable --> K[Plan saved]
  K --> L[User approval - active plan]
  L --> M[Exercise + pain/difficulty report]
  M --> N{Threshold crossed?}
  N -- no --> M
  N -- yes --> O[Plan suspended, reassessment / specialist warning]
```
Clinical suitability (Equation 1): the exercise is in the approved library **and** contraindications ∩ user's health conditions = ∅ **and** sets/reps/duration are within limits. Suspension (Equation 2): `pain ≥ θa` or `difficulty ≥ θz`.

## 3. API Endpoint Draft (`/api`)
> Current, detailed version: **`server/API.md`** (response shapes, error codes, screen mapping).

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/health` | Server health check | – |
| POST | `/auth/register`, `/auth/login` | Register / log in (JWT) | – |
| GET | `/auth/me` | Logged-in user | user |
| GET/PUT | `/profile` | Health profile / survey | user |
| GET | `/regions` | Body regions | – |
| GET | `/exercises?region=&difficulty=` | Approved exercises | user |
| GET | `/exercises/:id` | Exercise + video | user |
| POST | `/plans/generate` | Generate a plan (risk → suggest → filter) | user |
| GET | `/plans`, `/plans/:id` | My plans (daily/weekly) | user |
| POST | `/plans/:id/activate` | User approval | user |
| POST | `/plan-items/:id/feedback` | Pain/difficulty report (can trigger suspension) | user |
| POST/PUT | `/admin/exercises` | Add/approve exercises | admin/physio |
| POST | `/auth/forgot-password` | Email a reset code (**planned**, see §6) | – |
| POST | `/auth/reset-password` | Code + new password → password reset, user logged in (**planned**) | – |

Error format: `{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [...] } }`

## 4. Web Design (React + TypeScript)
**Technology:** Vite + React + TS, React Router, TanStack Query (API), React Hook Form + zod (survey form), Bootstrap/Tailwind (PDF: responsive, Bootstrap).

### Pages
1. **Login / Register** (+ **Forgot password**: email → code → new password; planned, see §6)
2. **Health Survey** (multi-step): personal info (age, height, weight) → activity level → pain region selection (body map: lower back, neck, shoulder, knee) and severity → red flag questions
3. **Specialist Referral Screen** (risky result; no plan, clear warning text)
4. **My Plans**: weekly view (7 day cards) + daily detail
5. **Exercise Detail**: video, step-by-step text, sets/reps/duration, "Done" + pain/difficulty feedback
6. **Plan Suspended** screen (reassessment / specialist referral)
7. **Profile / Settings**: update info, font size (this will be the only place), high contrast
8. (Later) **Specialist panel**: approve/add exercises

### Suggested folder structure
```
web/src/
├─ api/            # axios/fetch client, typed endpoint functions
├─ components/     # Button, Card, Stepper, BodyMap, PainSlider, VideoPlayer, ...
├─ features/       # auth, survey, plans, exercises, feedback
├─ pages/
├─ hooks/  context/  routes/
├─ types/          # types matching the server DTOs
└─ styles/
```

### UX and Accessibility (PDF goal 5)
- Dynamic font size and high contrast mode; WCAG AA contrast. Font size setting only in Profile → Settings instead of the A-/A+ in the top menu (planned, §6).
- Keyboard navigation, ARIA labels, form error messages that work with screen readers.
- Mobile-first responsive design; large tap targets (≥44px).
- A visible notice on every screen: "Bu uygulama tanı koymaz, muayenenin yerini almaz." (This app does not diagnose and does not replace an examination.)
- Pain report: 0–10 slider + face icons; instant warning on high pain.
- Empty/loading/error states are defined on every page.

### Visual style (draft)
Calm, trustworthy health theme: light background, a single accent colour (teal/blue), soft corners, plenty of space, simple cards. Colour/font tokens are defined in one place under `styles/` (light/dark/high contrast).

## 5. Security Design
- Password: bcrypt; session: short-lived JWT; rate limit + helmet + CORS restriction.
- Health data: visible only to its owner and authorised roles; no health data in logs.
- On a suspected breach: stop the service, reset the session key and passwords (PDF risk table).
- The AI gets minimal data (no identity data; age range, region, approved exercise IDs).

## 6. Prototype Feedback and Next Design Work
> The first prototype works end to end in Docker (2026-10-27, desktop visual check with Claude in Chrome: login → register → survey → create/approve plan → today's exercises).

### Fixed during the visual check (2026-10-27)
- [x] The web container showed `unhealthy`: healthcheck `localhost` → `127.0.0.1` (on Alpine it resolved to `::1`, nginx only listens on IPv4).
- [x] Survey step 4: question numbers slid onto the Evet/Hayır (Yes/No) row → moved into the question heading (legend) with a CSS counter.

### To do (project owner's first observations)
- [ ] **Font size control:** remove the A− / A+ buttons from the top menu; the setting stays only in Profile → Settings (the preference is still saved and applied to all pages).
- [ ] **Forgot password** (link on the login screen):
  1. The user enters their email → a 6-digit code is emailed.
  2. Code + new password (+ repeat) → the password is reset and the user is **logged in directly**.
  - Security: the code is stored **hashed** in the database, valid for 10–15 min, single use; attempts and request rate are limited (rate limit); an unregistered email gets the same response (no leak of whether an account exists); old sessions become invalid after the reset; the event goes into the login/activity logs.
  - New pages: `/sifremi-unuttum` (email) → `/sifre-yenile` (code + new password).
- [ ] **Sign-up notification email:** on a new registration, a "Welcome to FizyoPlan / you have signed up" email (no health data).
- [ ] **Email infrastructure:** a single `mailService` on the server (nodemailer, SMTP settings from `.env`).
  - Development: a **Mailpit** container in Docker Compose — email never leaves the machine, view it at http://localhost:8025.
  - Live: Brevo / Resend or another SMTP service (decision pending, see `docs/PLAN.md` §8).
  - Email templates in Turkish, simple, in the app's colours; no diagnosis/health information.
- [ ] Rest of the visual check: **mobile** width, dark/light theme, high contrast, admin panel.
- [ ] (Minor) The gap between the radio button and the heading on the activity cards is a bit tight — to be reviewed.
