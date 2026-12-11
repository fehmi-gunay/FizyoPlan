# API: today

Server: İP-12a · Page: İP-12b · Design: ekranlar.md § 4 TD-1
Prefix: `/api/today` · Schemas and exact JSON examples: `server/src/today/contract.ts` (`examples`)

Common: session cookie required (`ERR_UNAUTHENTICATED` 401); role `user` only (`ERR_FORBIDDEN` 403 otherwise); own data
only (K-2). Dates are `YYYY-MM-DD` in Europe/Istanbul (K-10), times ISO-8601 UTC. The server first runs the K-15
end-date check (an `active` plan whose end date has passed becomes `completed`).

### GET /api/today

Everything TD-1 shows, in one answer. The `state` field says which block the page draws; the other fields depend on it.

- **Who:** user, own data.
- **Request:** none.
- **Response:** `200`, one of seven shapes by `state`. Every shape has `date` (today) and `susOffer` (true = show the
  "Kullanılabilirlik anketi" card, K-21; see `docs/api/sus.md`).

| `state` | Page block | Extra fields |
|---------|-----------|--------------|
| `no_survey` | "Anketi doldur" (TD-1b) | none |
| `no_plan` | "Plan oluştur" (TD-1c); also after a rejected or terminated plan | none |
| `pending_approval` | "Planı incele" → PL-4 (TD-1d) | `plan` |
| `active` | today's exercises (TD-1a, f, g, h, j, m) | see below |
| `suspended` | danger box + "Bu hafta" card (TD-1e) | `plan`, `suspension`, `surveyUpdated`, `thisWeek` |
| `under_review` | "Planınız yeniden değerlendiriliyor." (TD-1) | `plan` |
| `completed` | "Planınızı tamamladınız." (TD-1i) | `plan`, `summary` |

`plan` is `{ id, status, startDate, endDate }` (dates null while `pending_approval`).

`active` example (abridged: the other exercises have the same shape):

```json
{
  "state": "active",
  "date": "2027-04-07",
  "susOffer": true,
  "plan": { "id": 7, "status": "active", "startDate": "2027-03-22", "endDate": "2027-04-18" },
  "week": 3,
  "day": 17,
  "isRestDay": false,
  "exercises": [
    {
      "id": 7049,
      "exerciseId": 12,
      "name": "Köprü kurma",
      "region": "lower_back",
      "difficulty": "medium",
      "mode": "reps",
      "sets": 3,
      "reps": 12,
      "durationSeconds": null,
      "done": false,
      "locked": false,
      "feedback": null,
      "date": "2027-04-07",
      "week": 3,
      "day": 17
    }
  ],
  "nextPlanExerciseId": 7049,
  "doneCount": 1,
  "totalCount": 4,
  "missedThisWeek": [
    {
      "id": 7046, "exerciseId": 21, "name": "Çene içe çekme", "region": "neck", "difficulty": "easy", "mode": "timed",
      "sets": 2, "reps": null, "durationSeconds": 30, "done": false, "locked": false, "feedback": null,
      "date": "2027-04-06", "week": 3, "day": 16
    }
  ],
  "tomorrowExerciseCount": 4,
  "thisWeek": {
    "week": 3,
    "startDate": "2027-04-05",
    "endDate": "2027-04-11",
    "doneCount": 8,
    "totalCount": 20,
    "percent": 40,
    "days": [
      { "date": "2027-04-05", "total": 4, "done": 4, "isToday": false },
      { "date": "2027-04-06", "total": 4, "done": 3, "isToday": false },
      { "date": "2027-04-07", "total": 4, "done": 1, "isToday": true },
      { "date": "2027-04-08", "total": 4, "done": 0, "isToday": false },
      { "date": "2027-04-09", "total": 0, "done": 0, "isToday": false },
      { "date": "2027-04-10", "total": 4, "done": 0, "isToday": false },
      { "date": "2027-04-11", "total": 0, "done": 0, "isToday": false }
    ]
  }
}
```

`active` fields:
- `week` 1-4, `day` 1-28 (plan day); `isRestDay` true when today has no exercises (then `exercises` is `[]`, TD-1g).
- `exercises`: today's, in display order: the next one first, then pending ones in plan order, locked ones, done ones last.
  A locked exercise (`locked: true`, K-17) has no button and its card does not open; it is not counted.
- `nextPlanExerciseId`: the first pending exercise that is not locked; `null` when nothing is left (TD-1h).
- `doneCount` / `totalCount`: today's counts, locked exercises left out ("4 egzersizden 1'i yapıldı").
- `missedThisWeek`: not done, not locked exercises of the past days of this week, newest day first.
- `tomorrowExerciseCount`: number of exercises tomorrow (0 = rest day); `null` on the last plan day.
- `thisWeek.days`: seven days; plan week n = plan days (n−1)×7+1 … n×7, starting on the approval day (K-10); `total` 0 is a rest day; the page derives "yapıldı / kısmen / bugün /
  gelecek / dinlenme" from `date`, `total`, `done` and `isToday`.

`suspended` example:

```json
{
  "state": "suspended",
  "date": "2027-04-07",
  "susOffer": false,
  "plan": { "id": 7, "status": "suspended", "startDate": "2027-03-22", "endDate": "2027-04-18" },
  "suspension": {
    "suspendedAt": "2027-04-07T06:45:00.000Z",
    "planExerciseId": 7049,
    "exerciseName": "Köprü kurma",
    "reasons": [{ "measure": "pain", "value": 7, "threshold": 7 }]
  },
  "surveyUpdated": false,
  "thisWeek": { "week": 3, "startDate": "2027-04-05", "endDate": "2027-04-11", "doneCount": 9, "totalCount": 20, "percent": 45, "days": ["…7 days as above…"] }
}
```

`suspension.reasons` lists each crossed measure with the reported value and the threshold at that time ("ağrıyı 7 olarak
bildirdiniz"); it is empty when the threshold rule could not be read (K-13). `surveyUpdated` is true when a survey was saved
after `suspendedAt` (K-14): the button then goes to PL-6b. `thisWeek` is `null` when today is after the plan's last day.

`completed` example:

```json
{
  "state": "completed",
  "date": "2027-04-19",
  "susOffer": true,
  "plan": { "id": 7, "status": "completed", "startDate": "2027-03-22", "endDate": "2027-04-18" },
  "summary": { "doneCount": 72, "totalCount": 80, "percent": 90 }
}
```

Short examples: `{ "state": "no_survey", "date": "2027-03-22", "susOffer": false }` and `{ "state": "no_plan", … }` (same
fields); `pending_approval` and `under_review` carry only `plan`.

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | The role is not `user` |
| ERR_DB_CONNECTION | 503 | The plan, the lock state or the rules cannot be read |

- **Rules:**
  - K-9 one open plan: `state` follows the open plan; with none, `completed` if the latest plan is `completed`, else `no_plan`.
  - K-10 day 1 = the approval date; a day with no exercises is a rest day.
  - K-12 / K-13 / K-14 / K-15 as described by `state`; K-17 locked exercises never count in `doneCount`, `totalCount`, `percent`.
  - K-21 `susOffer` is true only while the SUS status is `offered`.
  - K-28 the notice text is a web string, not an API field.

## Open points

- DECISION: all seven states share one endpoint and one `state` field; a state with no open plan after a `completed` plan stays `completed` until a new plan is requested (TD-1i "Yeni plan oluştur").
- DECISION: `missedThisWeek` leaves locked exercises out (K-17: they cannot be marked and do not count).
- The video length ("Video 0:45") is not stored, so it is not in the answer (see plan.md open points).
- No `ERR_` code is new in this area.
