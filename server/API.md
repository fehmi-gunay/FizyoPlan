# FizyoPlan API

Base URL: `http://localhost:4000/api` · Body: JSON · Auth: `Authorization: Bearer <token>`

## Getting started
Full setup: the root [`README.md`](../README.md). In short:
```bash
docker compose up -d mysql   # (in the root folder) database only, localhost:3308
cd server && npm install
cp .env.example .env         # DB_* values match the root .env
npm run db:seed              # regions + sample exercises (+ admin if SEED_ADMIN_* is set)
npm run dev                  # http://localhost:4000/api
npm test                     # tests (separate fizyoplan_test database)
```
With the whole system in Docker, the API is at `http://localhost:8080/api` through nginx (direct: `http://localhost:4001/api`).

## General rules
- **Error format** (every error is the same): `{ "error": { "code": "BAD_REQUEST", "message": "…", "details": [...] } }`
  - On validation errors `details` is a list of `[{ field, message }]`. Messages are in Turkish (shown to the user).
- **Status codes:** 400 invalid data · 401 login required / session invalid (the web app must log out) · 403 forbidden or wrong confirmation password (`INVALID_PASSWORD`) · 404 not found · 409 state conflict · 413 body > 100 KB · 422 plan could not be generated · 429 too many requests · 502/504 suggestion generator error.
- **Rate limit:** 300 requests / 15 min overall; in production login 10 / 15 min, register 10 / hour.
- **Roles:** `user` (default), `physio` (specialist physiotherapist), `admin`. The role is read from the database on every request.
- Notice to show the user on every screen: *"Bu uygulama tanı koymaz, muayenenin yerini almaz."* (This app does not diagnose and does not replace an examination.)

## Endpoint summary
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | – | Server + DB status |
| POST | `/auth/register` | – | Register → `{ user, token }` |
| POST | `/auth/login` | – | Log in → `{ user, token }` |
| GET | `/auth/me` | user | `{ user }` |
| PUT | `/auth/password` | user | Change password → 204 |
| DELETE | `/auth/me` | user | Delete the account and all health data (KVKK) → 204 |
| GET / PUT | `/profile` | user | Health survey |
| GET | `/regions` | – | Body regions |
| GET | `/exercises?region=&difficulty=` | user | Approved exercises |
| GET | `/exercises/:id` | user | Exercise detail |
| POST | `/plans/generate` | user | Generate a plan (draft) |
| GET | `/plans?status=&type=` | user | My plans (summary) |
| GET | `/plans/active` | user | Active plan |
| GET | `/plans/active/today?day=` | user | Today's exercises |
| GET | `/plans/:id` | user | Plan detail |
| POST | `/plans/:id/activate` | user | Approve the draft → active |
| POST | `/plans/:id/reassess` | user | Reassess a suspended plan |
| POST | `/plan-items/:id/feedback` | user | Pain/difficulty report |
| GET / POST | `/admin/exercises` | physio, admin | All exercises / new exercise |
| PUT | `/admin/exercises/:id` | physio, admin | Edit an exercise (approval is removed) |
| POST | `/admin/exercises/:id/approve` · `/unapprove` | physio, admin | Approve / unapprove |
| GET | `/admin/users` | admin | Users (no health data) |
| PATCH | `/admin/users/:id/role` | admin | Change role |
| GET | `/admin/audit-logs` | admin | Login / activity logs (paged) |
| GET | `/admin/stats` | physio, admin | Dashboard summary (counts only) |

---

## Authentication
**POST `/auth/register`** · `{ "email": "a@b.com", "password": "<password>" }`
Password 8-72 characters, at least one letter and one digit. → 201 `{ user: { id, email, role }, token }` · 409 email already registered.

**POST `/auth/login`** · `{ email, password }` → 200 `{ user, token }` · 401 `E-posta veya parola hatalı`.

**PUT `/auth/password`** · `{ currentPassword, newPassword }` → 204 · 403 `INVALID_PASSWORD`.

**DELETE `/auth/me`** · `{ password }` → 204. Profile, pain regions, plans and feedback are permanently deleted; the token becomes invalid.

## Health survey
**PUT `/profile`** (creates or updates)
```json
{
  "birthDate": "1995-05-10",
  "heightCm": 175,
  "weightKg": 72.5,
  "activityLevel": "sedentary | light | moderate | active",
  "redFlags": ["night_pain"],
  "conditions": ["akut_bel_fitigi"],
  "painRegions": [{ "regionCode": "lower_back", "severity": 6 }]
}
```
- Under 18 → 400. `heightCm` 100-250, `weightKg` 30-300, `severity` 0-10.
- `regionCode`: `neck`, `shoulder`, `lower_back`, `knee`.
- `redFlags` codes (asked as yes/no questions in the survey; no plan is generated if any is checked): `unexplained_weight_loss`, `night_pain`, `numbness_weakness`, `bladder_bowel_dysfunction`, `recent_trauma`, `fever`, `cancer_history`, `chest_pain` (`src/config/clinical.ts`).
- `conditions`: diagnosed conditions that match the exercise contraindication codes.

**GET `/profile`** → `{ profile: { ...the fields above, id, userId, createdAt, updatedAt } }` · 404 survey not filled in.

## Exercises
**GET `/exercises?region=knee&difficulty=easy`** → `{ exercises: [{ id, title, description, videoUrl, difficulty, setsMin, setsMax, repsMin, repsMax, durationMin, durationMax, regions: [{ id, code, name }], contraindications: [{ condition }] }] }`. Only approved exercises are returned. `duration*` is in seconds.

## Plans
**POST `/plans/generate`** · `{ "type": "weekly" | "daily" }` (default `weekly`)

Flow: risk assessment → suitable approved exercises → suggestion generator → schema check → clinical validation → draft plan.

| Result | Response |
|---|---|
| Plan created | 201 `{ outcome: "created", plan, rejected: [{ exerciseId, day, reason }] }` |
| Specialist referral | 200 `{ outcome: "referral", riskLevel: "risky" \| "unassessable", reasons: [...] }` → **Specialist Referral screen** |
| No suitable exercise/suggestion | 422 `NO_SUITABLE_EXERCISES` / `NO_SUITABLE_PLAN` |
| Suggestion generator error | 502 `SUGGESTION_FAILED` / `SUGGESTION_INVALID`, 504 `SUGGESTION_TIMEOUT` (no plan saved) |

Referral reasons: no survey, no pain region, red flag, age > 75, BMI outside 16-40, pain ≥ 8 in any region.

**Plan object**
```json
{
  "id": 1, "type": "weekly", "status": "draft | active | suspended | completed",
  "activatedAt": null, "suspendedAt": null, "createdAt": "…", "updatedAt": "…",
  "items": [{
    "id": 10, "exerciseId": 7, "day": 1, "sets": 2, "reps": 10, "durationSec": 5,
    "exercise": { "id": 7, "title": "Pelvik Tilt", "description": "…", "videoUrl": null, "difficulty": "easy" },
    "feedback": [{ "id": 1, "pain": 2, "difficulty": 4, "createdAt": "…" }]
  }]
}
```
`day`: 1-7 in a weekly plan, 1 in a daily plan.

**GET `/plans?status=active&type=weekly`** → `{ plans: [{ id, type, status, activatedAt, suspendedAt, createdAt, updatedAt, itemCount }] }` (newest first).

**GET `/plans/active`** → `{ plan }` (with items and feedback) or `{ plan: null }`.

**GET `/plans/active/today?day=3`** → `{ plan: { id, type, status, activatedAt }, day, items: [{ ...item, completed, todayFeedback }] }`.
In a weekly plan the day is computed from the activation date (`(days passed % 7) + 1`). Another day can be requested with `day` (1-7). With no active plan: `{ plan: null, day: null, items: [] }`.

**POST `/plans/:id/activate`** → `{ plan }`. Only `draft` (otherwise 409). Risk is checked again (422 `REFERRAL_REQUIRED` if not acceptable). The previous active plan becomes `completed`.

**POST `/plan-items/:id/feedback`** · `{ "pain": 0-10, "difficulty": 1-10 }` → 201 `{ feedback, planStatus, suspended, message }`.
If pain ≥ 7 or difficulty ≥ 9 the plan is **suspended** (`suspended: true`) → **Plan Suspended screen**. 409 if the plan is not active.

**POST `/plans/:id/reassess`** (only `suspended`, otherwise 409)
- Survey not refilled since the suspension → `{ canGenerate: false, riskLevel: "unassessable", reasons }`.
- Survey up to date but risk not acceptable → `{ canGenerate: false, riskLevel, reasons }` (specialist referral).
- Acceptable → `{ canGenerate: true, message }`, the plan becomes `completed`; the user can generate a new plan.

## Admin / specialist
**POST `/admin/exercises`**
```json
{
  "title": "Pelvik Tilt", "description": "…", "videoUrl": "https://…",
  "difficulty": "easy", "setsMin": 2, "setsMax": 3, "repsMin": 10, "repsMax": 15,
  "durationMin": 5, "durationMax": 10,
  "regionCodes": ["lower_back"], "contraindications": ["akut_bel_fitigi"]
}
```
→ 201 `{ exercise }`. A new exercise starts `approved: false`; until approved it is hidden from users and never enters plans.

**PUT `/admin/exercises/:id`** — any of the fields (partial). `regionCodes`/`contraindications` are rewritten if sent. Every edit removes the approval.

**POST `/admin/exercises/:id/approve`** / **`/unapprove`** → `{ exercise }` (`approvedBy` = approver).

**GET `/admin/exercises?approved=false&region=neck`** → `{ exercises }` (including unapproved).

**GET `/admin/users`** → `{ users: [{ id, email, role, createdAt }] }` · **PATCH `/admin/users/:id/role`** `{ role }` → `{ user }` (an admin cannot change their own role).

Admin account: set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`, then `npm run db:seed`.

### Login / activity logs
For security these events are written to the `audit_logs` table (with IP + browser info, **no health data**):
`login_success`, `login_failed` (including attempts with unregistered emails), `register`, `password_change`, `account_delete`, `role_change`, `exercise_create`, `exercise_update`, `exercise_approve`, `exercise_unapprove`.
- `meta`: `{ targetUserId, targetEmail, previousRole, role }` on a role change, `{ exerciseId, title }` on exercise actions.
- KVKK: when an account is deleted, the email in that user's old records is removed and `userId` becomes null; the `account_delete` record holds no identity data.
- If the log write fails, the main action is not affected.

**GET `/admin/audit-logs?action=&userId=&email=&from=&to=&page=1&pageSize=25`** (admin only)
- `email` partial match; `from`/`to` `YYYY-MM-DD` (start/end of day) or an ISO date; `pageSize` at most 100.
- → `{ logs: [{ id, action, email, userId, ip, userAgent, meta, createdAt, user: { id, email, role } | null }], page, pageSize, total }` (newest first).

**GET `/admin/stats`** (physio, admin)
```json
{
  "users": { "total": 10, "byRole": { "user": 9, "physio": 0, "admin": 1 }, "newLast7Days": 10 },
  "profiles": { "total": 4 },
  "plans": { "byStatus": { "draft": 1, "active": 1, "suspended": 0, "completed": 2 } },
  "feedback": { "last7Days": 3, "suspensionsLast7Days": 2 },
  "exercises": { "approved": 12, "pending": 0 },
  "logins": { "successLast7Days": 1, "failedLast7Days": 1, "last24h": 1 }
}
```
