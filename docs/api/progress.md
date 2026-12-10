# API: progress

Server: İP-25a · Page: İP-25b · Design: ekranlar.md § 19 PR-1
Prefix: `/api/progress` · Schemas and exact JSON examples: `server/src/progress/contract.ts` (`examples`)

Common: session cookie required (`ERR_UNAUTHENTICATED` 401); role `user` only (`ERR_FORBIDDEN` 403 otherwise); own data
only (K-2). Dates `YYYY-MM-DD` in Europe/Istanbul (K-10). The K-15 end-date check runs first.

### GET /api/progress

PR-1 data for the current plan, or the latest finished plan when none is open (KAPSAM § 9.2). The `state` field says which
block the page draws.

- **Who:** user, own data.
- **Request:** none.
- **Response:** `200`, one of three shapes by `state`:
  - `no_plan`: no plan, or the only plans were never approved (PR-1d "Henüz planınız yok."). Field `hasSurvey` is true when the user has a survey (page: "Plan oluştur"), false when not (page: "Anketi doldur").
  - `pending_approval`: a plan waits for approval (PR-1d "Planınız onayınızı bekliyor."). Field `planId`.
  - `plan`: the numbers below.

```json
{ "state": "no_plan", "hasSurvey": true }
```

```json
{ "state": "pending_approval", "planId": 7 }
```

```json
{
  "state": "plan",
  "today": "2027-04-07",
  "plan": { "id": 7, "status": "active", "startDate": "2027-03-22", "endDate": "2027-04-18", "currentWeek": 3, "currentWeekDay": 3 },
  "summary": { "percent": 51, "doneCount": 41, "totalCount": 80, "plannedUntilTodayCount": 52, "exerciseDayCount": 13 },
  "weeks": [
    { "week": 1, "startDate": "2027-03-22", "endDate": "2027-03-28", "state": "past", "doneCount": 17, "totalCount": 20, "percent": 85 },
    { "week": 2, "startDate": "2027-03-29", "endDate": "2027-04-04", "state": "past", "doneCount": 16, "totalCount": 20, "percent": 80 },
    { "week": 3, "startDate": "2027-04-05", "endDate": "2027-04-11", "state": "current", "doneCount": 8, "totalCount": 20, "percent": 40 },
    { "week": 4, "startDate": "2027-04-12", "endDate": "2027-04-18", "state": "upcoming", "doneCount": 0, "totalCount": 20, "percent": 0 }
  ],
  "series": [
    { "date": "2027-03-22", "pain": 3.8, "difficulty": 5.0 },
    { "date": "2027-03-23", "pain": 3.5, "difficulty": 4.8 },
    { "date": "2027-04-07", "pain": 2.0, "difficulty": 3.0 }
  ],
  "thresholds": { "pain": 7, "difficulty": 9 }
}
```

Fields of `plan`-state:
- `plan.status`: any of `active`, `suspended`, `under_review`, `completed`, `terminated` (never `pending_approval`, that is its own state) (a terminated plan that had started). The badge follows it ("Aktif", "Askıda", "Tamamlandı"). `currentWeek` / `currentWeekDay` are `null` when the plan is finished (`completed` / `terminated`, even before its end date) or after its last day.
- `summary.percent`: done / all plan exercises, locked ones left out (K-17), rounded; `doneCount` / `totalCount` the same counts ("41 / 80").
  `plannedUntilTodayCount`: exercises planned up to and including today (all of them on a finished plan) ("41 / 52"). `exerciseDayCount`: days with at least one marked exercise ("13").
- `weeks`: always four. `state`: `current` (today is in it, page adds " · bu hafta"), `past` (ended; every week of a finished plan, even one that finished early), `upcoming` ("Henüz başlamadı", no bar). `percent` is 0 when `totalCount` is 0.
- `series`: one point per day with at least one mark, oldest first; `pain` and `difficulty` are the day's averages with at most one decimal (0-10). It includes the day that suspended the plan. Empty list = "Henüz işaretlenmiş egzersiz yok." (PR-1c).
- `thresholds`: the K-13 values for the chart lines; `null` when the rule cannot be read (the page draws no line). The table view has no thresholds.

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | The role is not `user` |
| ERR_DB_CONNECTION | 503 | Plans, marks or rules cannot be read |

- **Rules:** K-12 (pain and difficulty), K-13 (threshold lines), K-15, K-17 (locked ones do not count), K-20 (the user's view of D: done / planned).

## Open points

- The open plan comes first (K-9): a plan waiting for approval gives `pending_approval` even when an older finished plan exists; an open started plan (`active`, `suspended`, `under_review`) is shown; with none open, the latest *started* plan (`completed` or `terminated` after approval, KAPSAM § 9.2); a rejected plan is skipped.
- DECISION: daily averages are over all marks of that day (all exercises), rounded to one decimal by the server.
- No `ERR_` code is new in this area.
