# API: reassessment and My plan

Server: İP-24a · Page: İP-24b · Design: ekranlar.md § 17 PL-5, § 18 PL-6
Prefix: `/api/reassessment` · Schemas and exact JSON examples: `server/src/reassessment/contract.ts` (`examples`)

**PL-5 "My plan" (current and past plans, week switcher) is served here**, not by the plan area. The plan area
(`docs/api/plan.md`) only serves the plan waiting for approval (PL-4). The plan shape (`planDetail`) is shared from
`server/src/plan/contract.ts`; here it is extended with `weekSummaries`, counts and the current week.

Common: session cookie required (`ERR_UNAUTHENTICATED` 401); role `user` only (`ERR_FORBIDDEN` 403 otherwise); own data
only (K-2). Dates `YYYY-MM-DD` in Europe/Istanbul, times ISO-8601 UTC. Every GET first runs the K-15 end-date check.
Examples are **abridged** (`…` = repeated shape); the full JSON is in the contract file.

### GET /api/reassessment/my-plan

PL-5 data: the open plan with all four weeks, and the finished plans.

- **Who:** user, own data.
- **Request:** none. The week switcher works on the answer (all four weeks are in it); the page keeps the week in the address.
- **Response:** `200`

```json
{
  "hasSurvey": true,
  "today": "2027-04-07",
  "plan": {
    "id": 7,
    "status": "active",
    "createdAt": "2027-03-22T06:50:00.000Z",
    "startDate": "2027-03-22",
    "endDate": "2027-04-18",
    "weeks": ["… 4 weeks × 7 days, shape of docs/api/plan.md …"],
    "currentWeek": 3,
    "currentWeekDay": 3,
    "weekSummaries": [
      { "week": 1, "startDate": "2027-03-22", "endDate": "2027-03-28", "doneCount": 20, "totalCount": 20, "percent": 100 },
      { "week": 2, "startDate": "2027-03-29", "endDate": "2027-04-04", "doneCount": 20, "totalCount": 20, "percent": 100 },
      { "week": 3, "startDate": "2027-04-05", "endDate": "2027-04-11", "doneCount": 8, "totalCount": 20, "percent": 40 },
      { "week": 4, "startDate": "2027-04-12", "endDate": "2027-04-18", "doneCount": 0, "totalCount": 20, "percent": 0 }
    ],
    "doneCount": 48,
    "totalCount": 80,
    "percent": 60
  },
  "pastPlans": [
    { "id": 5, "status": "completed", "startDate": "2027-01-04", "endDate": "2027-01-31", "doneCount": 60, "totalCount": 80, "percent": 75 }
  ]
}
```

Fields:
- `plan`: the open plan (`pending_approval`, `active`, `suspended` or `under_review`), or `null` when there is none. A
  `pending_approval` plan is returned too (dates are a preview, `startDate` / `endDate` null); the page shows the "Planı incele" box instead of the week view.
- `plan.weeks[].days[].exercises[]`: `id`, `exerciseId`, `name`, `region`, `difficulty`, `mode`, `sets`, `reps` (`number | null`), `durationSeconds` (`number | null`; only the exercise's own measure is a number),
  `done`, `locked`, `feedback` (`{pain, difficulty}` or null). The page derives each row's state: done / "Yapılmadı" (not done and the day is before `today`) /
  "Bekliyor" / "Uzman incelemesinde" (`locked`); a row is a link (→ EX-1) only for a today-or-past day of an `active` plan: a locked row of such a day is a link too (EX-1h shows its locked state, PL-5d); a future day and a plan that is not `active` have no links.
- `currentWeek` / `currentWeekDay`: where today is inside the plan (1-4, 1-7); `null` before the start or after the end. Default selected week: `currentWeek`, else week 4.
- `weekSummaries`: always 4 entries; locked exercises left out of the counts (K-17); `percent` is 0 when `totalCount` is 0.
- `doneCount` / `totalCount` / `percent`: whole plan, locked left out.
- `pastPlans`: finished plans that were started (`completed`, or `terminated` after approval), newest first. A rejected plan (never approved) is not listed. Empty list = no section.
- `hasSurvey`: false when the user has no survey (empty block "Önce sağlık anketini doldurun.").

Empty states: `{ "hasSurvey": true, "today": "2027-04-19", "plan": null, "pastPlans": [ … ] }` (PL-5e) and
`{ "hasSurvey": false, "today": "2027-03-22", "plan": null, "pastPlans": [] }` (PL-5g with no survey).

- **Errors:** ERR_UNAUTHENTICATED 401, ERR_FORBIDDEN 403, ERR_DB_CONNECTION 503.
- **Rules:** K-9, K-10, K-12 (future days are not links), K-15 (completion check), K-17 (locked rows).

### GET /api/reassessment/plans/:planId

A finished plan, read-only (PL-5f).

- **Who:** user, the plan's owner only.
- **Request:** path `planId` (positive whole number).
- **Response:** `200` `{ "plan": <same shape as `plan` above> }` with `status` `completed` or `terminated` (the schema accepts no other), `currentWeek` and
  `currentWeekDay` `null` (the page selects week 4), all rows not links.

```json
{ "plan": { "id": 5, "status": "completed", "startDate": "2027-01-04", "endDate": "2027-01-31", "currentWeek": null, "currentWeekDay": null, "weeks": ["…"], "weekSummaries": ["… 4 entries …"], "doneCount": 60, "totalCount": 80, "percent": 75, "createdAt": "2027-01-04T06:50:00.000Z" } }
```

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | Not the owner, unknown id, or the role is not `user` |
| ERR_INVALID_INPUT | 400 | `planId` is not a positive whole number |
| ERR_INVALID_STATE | 409 | The plan is not finished or never started (the open plan is read with `my-plan`) |

- **Rules:** KAPSAM § 9.2 PL-5: past plans are read-only.

### GET /api/reassessment/status

PL-6 data: why the plan stopped and whether "Yeniden değerlendir" may be pressed.

- **Who:** user, own plan.
- **Request:** none.
- **Response:** `200`

```json
{
  "plan": { "id": 7, "status": "suspended", "startDate": "2027-03-22", "endDate": "2027-04-18" },
  "suspension": {
    "suspendedAt": "2027-04-07T06:45:00.000Z",
    "planExerciseId": 7049,
    "exerciseName": "Köprü kurma",
    "reasons": [{ "measure": "pain", "value": 7, "threshold": 7 }]
  },
  "surveyUpdatedAt": "2027-04-07T07:12:00.000Z",
  "canReassess": true
}
```

- `plan`: the open plan, `null` when none. `suspension` is set while the plan is `suspended` or `under_review`, else `null`;
  `reasons` empty when the threshold rule could not be read.
- `surveyUpdatedAt`: time of the newest survey **only if** it was saved after `suspension.suspendedAt` (K-14), else `null`
  (PL-6a vs PL-6b: "Bugün 10:12'de güncellendi.").
- `canReassess`: true only when `plan.status` is `suspended` and `surveyUpdatedAt` is set. The page shows "Yeniden değerlendir" exactly then.
- When `plan.status` is not `suspended` / `under_review` the page opens PL-5; `under_review` shows PL-6c (waiting).
- No plan: `{ "plan": null, "suspension": null, "surveyUpdatedAt": null, "canReassess": false }`.

- **Errors:** ERR_UNAUTHENTICATED 401, ERR_FORBIDDEN 403, ERR_DB_CONNECTION 503.
- **Rules:** K-13, K-14.

### POST /api/reassessment/start

"Yeniden değerlendir" (PL-6b → PL-6c → result). `suspended` → `under_review` → K-14 result, all in one transaction. The
call returns when the result is known (a few seconds).

- **Who:** user, own suspended plan.
- **Request:** no fields (the plan and the survey are taken from the session user, never from the body, K-2).
- **Response:** `200`

```json
{
  "outcome": "resumed",
  "plan": { "id": 7, "status": "active", "startDate": "2027-03-22", "endDate": "2027-04-18" },
  "changes": [
    {
      "planExerciseId": 7049,
      "exerciseName": "Köprü kurma",
      "mode": "reps",
      "action": "reduced",
      "before": { "sets": 3, "reps": 12, "durationSeconds": null },
      "after": { "sets": 2, "reps": 8, "durationSeconds": null },
      "remainingDays": 7
    }
  ],
  "reasons": []
}
```

`outcome`: `resumed` (plan `active` again, PL-6d), `terminated_no_exercises` (nothing left, plan `terminated`, PL-6 "Planınızda
egzersiz kalmadı"; every change is `removed`, `after` null), `terminated_risky` (K-4 risky: `reasons` as in
`docs/api/plan.md`, plan `terminated`, PL-6e), `terminated_unassessable` (K-4 unassessable on the new survey, e.g. a selected red-flag symptom that matches no rule or an invalid survey; `reasons` empty, plan `terminated`; this is an outcome, not an error, KAPSAM K-14).
`changes` lists exercises reduced or removed for the remaining days (empty on a risky or unassessable end). Each change has `mode` (`reps` or `timed`, the exercise's mode in the plan): the page shows "sets × reps tekrar" for `reps` and "sets × seconds sn" for `timed`.
If the plan becomes `completed` right away (every remaining unlocked exercise was done, K-14, K-15), `outcome` is `resumed` and `plan.status` is `completed`.

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | The role is not `user` |
| ERR_INVALID_STATE | 409 | The plan is not `suspended`, or no survey was saved after it was suspended (K-14) |
| ERR_RULE_NOT_FOUND | 500 | The threshold rule or the other rule data cannot be read at all (a technical failure): the plan stays `suspended` (PL-6f). A red flag with no rule is not this error: it ends as `terminated_unassessable` |
| ERR_DB_CONNECTION | 503 | Rules or exercises cannot be read: the plan stays `suspended` (PL-6f) |

- **Rules:**
  - K-14 only from `suspended`; the survey must have been saved after the suspension; the AI is not called.
  - K-14 details: the exercise that suspended the plan always counts as crossed; remaining days = its days not done yet; if the
    minimum would raise any value, the exercise is removed; locked exercises that crossed are reduced or removed too.
  - K-4 risky or unassessable → `terminated` and the referral warning.
  - On `failed` the transaction rolls back and the plan stays `suspended`.

## Open points

- DECISION: PL-5 "My plan" lives in this area (`my-plan`, `plans/:planId`), reusing the `planDetail` shape of the plan area; the plan area serves only the pending plan (PL-4). Said in both docs.
- DECISION: `my-plan` returns all four weeks at once (≤ 28 days × a few exercises) so the week switcher needs no request; a week is not a query parameter.
- DECISION: a plan that was rejected (never approved) is not listed in `pastPlans`; it has no dates and never ran. ST-3 lists every plan.
- DECISION: row state ("Yapılmadı", "Bekliyor", link or not) is derived by the page from `done`, `locked`, `date`, `today` and the plan status; the server sends no per-row state.
- DECISION: the result of a finished reassessment is only in the `start` answer; opening PL-6 later on an `active` plan shows PL-5 (no stored result).
- No `ERR_` code is new in this area.
