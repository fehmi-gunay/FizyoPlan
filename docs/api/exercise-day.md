# API: exercise-day (exercise detail, marking done)

Server: İP-23a · Page: İP-23b · Design: ekranlar.md § 10 EX-1, § 11 EX-2
Prefix: `/api/exercise-day` · Schemas and exact JSON examples: `server/src/exercise-day/contract.ts` (`examples`)

Common: session cookie required (`ERR_UNAUTHENTICATED` 401); role `user` only (`ERR_FORBIDDEN` 403 otherwise). The
`:planExerciseId` path parameter is the id of one exercise on one plan day (the `id` of a plan exercise in
`docs/api/plan.md`). A plan exercise of another user, or an unknown id, answers `ERR_FORBIDDEN` 403 (ids cannot be probed).
A bad id (`abc`, `0`) answers `ERR_INVALID_INPUT` 400 with `fields.planExerciseId`.

### GET /api/exercise-day/:planExerciseId

Everything EX-1 shows for one exercise on one day.

- **Who:** user, the plan's owner only.
- **Request:** path `planExerciseId`.
- **Response:** `200`

```json
{
  "planExercise": {
    "id": 7049,
    "planId": 7,
    "week": 3,
    "weekDay": 3,
    "date": "2027-04-07",
    "isToday": true,
    "planEndDate": "2027-04-18",
    "mode": "reps",
    "sets": 3,
    "reps": 12,
    "durationSeconds": null,
    "done": false,
    "locked": false,
    "canMark": true,
    "feedback": null,
    "thresholds": { "pain": 7, "difficulty": 9 },
    "exercise": {
      "id": 12,
      "name": "Köprü kurma",
      "region": "lower_back",
      "difficulty": "medium",
      "description": "Kalça ve bel kaslarını güçlendiren köprü hareketi.",
      "steps": [
        "Sırtüstü uzanın, dizlerinizi bükün, ayak tabanlarınızı kalça genişliğinde yere basın.",
        "Kollarınız yanlarda, avuçlarınız yere dönük dursun.",
        "Karnınızı hafifçe sıkın ve kalçanızı, omuzlarınızla dizleriniz düz bir çizgi olana kadar kaldırın.",
        "2 saniye bekleyin, sonra kalçanızı yavaşça indirin.",
        "Ağrınız artarsa durun."
      ],
      "videoUrl": "https://videos.fizyoplan.example/kopru-kurma.mp4"
    }
  }
}
```

Fields:
- `week` 1-4 and `weekDay` 1-7 give "3. hafta, 3. gün". `date` is the day of the plan the exercise belongs to; `isToday`
  tells EX-1a (today) from EX-1e (an earlier day: "Bu egzersiz 6 Nisan Salı gününe ait", open until `planEndDate`).
- `mode`: `reps` shows sets × reps, `timed` shows sets × `durationSeconds` and the timer; `sets` is always a number; of `reps` and `durationSeconds` only the one of the mode is a number, the other is `null` (K-8).
- `done: true` → EX-1d: `feedback` holds `{ pain, difficulty, note, recordedAt }` (note `null` when none); `canMark` is false.
- `locked: true` → EX-1h: `canMark` is false and `exercise.description`, `exercise.steps` and `exercise.videoUrl` are
  `null` (a locked exercise shows only its warning, K-17); `name`, `region`, `difficulty` stay.
- `canMark` is true exactly when the exercise is not done and not locked (the plan is `active` and the day has come,
  otherwise the request fails, see below).
- `thresholds`: the K-13 values the EX-2 warnings use ("7 ve üstü planınızı durdurur"); `null` when the rule cannot be read
  (the page then shows no threshold warning).
- `exercise.steps`: the stored step text split into lines in order, empty lines dropped.

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | Not the owner, unknown id, or the role is not `user` |
| ERR_INVALID_INPUT | 400 | `planExerciseId` is not a positive whole number |
| ERR_INVALID_STATE | 409 | The plan is not `active` (pending, suspended, under review, completed or terminated: rows are not links there), or the day is in the future |
| ERR_DB_CONNECTION | 503 | The exercise or the lock state cannot be read |

- **Rules:** K-12 (day 1 … today, active plan only), K-17 (locked: no video, no steps), K-28 (the notice is a web string).

### POST /api/exercise-day/:planExerciseId/complete

Marks the exercise done with pain and difficulty (EX-2 "Kaydet"). A progress record and a feedback row are saved
together; the K-13 threshold check and the K-15 completion check run in the same transaction.

- **Who:** user, the plan's owner only.
- **Request:** path `planExerciseId`; body:

| Field | Type | Limits |
|-------|------|--------|
| `pain` | whole number | required, 0-10 (KAPSAM § 6) |
| `difficulty` | whole number | required, 0-10 |
| `note` | string | optional, at most 500 characters; an empty string is stored as no note |

```json
{ "pain": 7, "difficulty": 4, "note": "Kalçamı kaldırınca belime batma oldu." }
```

Any other key (`userId`, `done`, `planId`, …) is dropped (K-2). The note is health data: never logged (K-26).

- **Response:** `201`

```json
{
  "feedback": {
    "planExerciseId": 7049,
    "pain": 7,
    "difficulty": 4,
    "note": "Kalçamı kaldırınca belime batma oldu.",
    "recordedAt": "2027-04-07T06:45:00.000Z"
  },
  "plan": { "id": 7, "status": "suspended" },
  "suspension": {
    "suspendedAt": "2027-04-07T06:45:00.000Z",
    "planExerciseId": 7049,
    "exerciseName": "Köprü kurma",
    "reasons": [{ "measure": "pain", "value": 7, "threshold": 7 }]
  }
}
```

`plan.status` is the status after the save: `active` (`suspension` is `null`; page → TD-1f), `suspended` (a threshold was
reached, K-13; `suspension` set; page → TD-1e) or `completed` (this was the last open exercise, K-15). If the last open exercise also reaches a threshold, the plan is `suspended` first (K-13) and is not completed: completion can follow only after a reassessment (K-14, K-15), so `plan.status` is never `completed` together with a `suspension`. `suspension` is set
exactly when `plan.status` is `suspended`; its `reasons` is empty when the threshold rule could not be read (the plan is
suspended anyway, K-13).

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | Not the owner, unknown id, or the role is not `user` |
| ERR_INVALID_INPUT | 400 | A field is missing or out of range: `fields.pain`, `fields.difficulty` (`required`, `invalid`, `too_small`, `too_big`), `fields.note` (`too_big`) |
| ERR_INVALID_STATE | 409 | The plan is not `active` (e.g. suspended meanwhile: page shows "Planınız şu anda askıda"), the day is in the future, the exercise is locked (K-17), or it is already done |
| ERR_DB_CONNECTION | 503 | Nothing was saved |

- **Rules:**
  - K-12 only the owner, only while the plan is `active`, only day 1 … today (past days allowed until the end date, future never), only once.
  - K-13 pain ≥ θa or difficulty ≥ θz suspends the plan in the same transaction; thresholds come from the rule, never from the client.
  - K-15 the plan becomes `completed` when every unlocked exercise is done.
  - K-17 a locked exercise cannot be marked and does not count.

## Open points

- DECISION: every refused state (plan not active, future day, locked, already done) answers `ERR_INVALID_STATE` 409; the page knows beforehand from `canMark`, so it does not need separate codes.
- DECISION: `GET` is refused (`ERR_INVALID_STATE`) for a plan that is not `active` and for a future day — less data shown; KAPSAM § 9.2 only opens EX-1 from active-plan rows of today and past days.
- DECISION: `exercise.steps` is an array of lines split from the stored text; the schema stores one text and KAPSAM does not say how steps are separated. İP-23a / İP-15a must agree on one line per step.
- The video length is not stored; no field carries it.
- No `ERR_` code is new in this area.
