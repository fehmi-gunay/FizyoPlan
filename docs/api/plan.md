# API: plan (request, preview, approve, reject)

Server: İP-11a · Page: İP-11b · Design: ekranlar.md § 6 PL-1, § 7 PL-2, § 8 PL-3, § 9 PL-4
Prefix: `/api/plans` · Schemas and exact JSON examples: `server/src/plan/contract.ts` (`examples`)

Common to every endpoint: the session cookie is required (`ERR_UNAUTHENTICATED` 401 without it); the role must be
`user` (`ERR_FORBIDDEN` 403 for `expert` / `admin`); a user reaches only their own plans (K-2). The error body is
`{ "code": "ERR_…", "fields"?: {…} }`. Times are ISO-8601 UTC, calendar days `YYYY-MM-DD` (Europe/Istanbul, K-10).
Examples below show a plan **abridged** (`…` = the same shape repeated: four weeks of seven days); the full JSON is
`examples.createPlanCreated` in the contract file.

Where "My plan" (PL-5, current and past plans, week switcher) lives: in the **reassessment** area
(`docs/api/reassessment.md`, `GET /api/reassessment/my-plan`). This area serves only the plan waiting for approval.
The plan shapes (`planDetail`, `planDay`, `planDayExercise`, `riskReason`, `suspensionInfo`) are defined in
`plan/contract.ts` and reused by the other areas.

### POST /api/plans

Requests a new plan (PL-1). The server runs the K-5 order on the user's current survey: survey → risk (K-4) → candidate
list (K-7) → AI (K-6) → clinical filter (K-8) → save in one transaction. May take up to about 30 seconds.

- **Who:** user, own survey only.
- **Request:** no fields. Body `{}` (or none); any key sent is dropped (the survey, user and status are never read from
  the request, K-2, K-6).
- **Response:**
  - `201` `outcome: "created"`: the plan was saved with status `pending_approval` (page: PL-4).
  - `200` `outcome: "risky"`: no plan was made; `reasons` says why (page: PL-2). Not an error.

```json
{
  "outcome": "created",
  "plan": {
    "id": 7,
    "status": "pending_approval",
    "createdAt": "2027-03-22T06:50:00.000Z",
    "startDate": null,
    "endDate": null,
    "weeks": [
      {
        "week": 1,
        "days": [
          {
            "day": 1,
            "date": "2027-03-22",
            "exercises": [
              {
                "id": 7000,
                "exerciseId": 11,
                "name": "Kedi-deve esnetmesi",
                "region": "lower_back",
                "difficulty": "easy",
                "mode": "reps",
                "sets": 2,
                "reps": 10,
                "durationSeconds": null,
                "done": false,
                "locked": false,
                "feedback": null
              }
            ]
          },
          { "day": 5, "date": "2027-03-26", "exercises": [] }
        ]
      }
    ]
  }
}
```

```json
{
  "outcome": "risky",
  "reasons": [
    { "kind": "red_flag", "key": "night_pain", "label": "Geceleri geçmeyen ağrı" },
    { "kind": "recent_surgery" }
  ]
}
```

Fields: `weeks` always has 4 entries and each `days` 7; an empty `exercises` list is a rest day (K-10).
`mode` is `reps` (show sets × reps) or `timed` (show sets × `durationSeconds`); `sets` is always a number; of `reps` and `durationSeconds` only the one of the mode is a number (`reps` for `reps`, `durationSeconds` for `timed`), the other is `null` (K-8, KAPSAM § 6).
While the plan is `pending_approval`, `startDate` / `endDate` are `null` and every `date` is the date the day would
have if the plan were approved today; approval fixes them. `riskReason.kind`: `red_flag` (with the list `key` and its
specialist `label` as stored), `recent_surgery`, `trauma_history`. The page builds "Yakın zamanda ameliyat: Evet" from the kind.

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | The role is not `user` |
| ERR_INVALID_INPUT | 400 | The survey is missing or invalid (K-4 `unassessable`); no `fields` (page: PL-3a) |
| ERR_INVALID_STATE | 409 | The user already has a plan in `pending_approval`, `active`, `suspended` or `under_review` (K-9) |
| ERR_PLAN_NOT_CREATED | 422 | No suggestion passed the clinical filter, or the candidate list is empty (K-5, K-8; PL-3b) |
| ERR_RULE_NOT_FOUND | 500 | The risk rules cannot be read, or a selected red flag has no rule (K-4; PL-3c) |
| ERR_AI_TIMEOUT | 504 | The AI did not answer within 30 seconds (K-6; PL-3c) |
| ERR_AI_INVALID_RESPONSE | 502 | The AI answer does not match the JSON schema (K-6; PL-3c) |
| ERR_AI_UNAVAILABLE | 503 | The AI service cannot be reached (PL-3c) |
| ERR_DB_CONNECTION | 503 | Rules or exercises cannot be read (K-8; PL-3c) |
| ERR_RATE_LIMITED | 429 | Too many plan requests (K-27; PL-3d) |

- **Rules:**
  - K-4: risk assessment runs before any AI call; `risky` = a selected red flag matches a `red_flag` rule, or recent surgery, or trauma history.
  - K-5: strict order, saved only at the end in one transaction; on any failure nothing is saved.
  - K-6: only age, height, weight, activity level, pain regions, chronic conditions and the candidate list go to the AI.
  - K-8: failing suggestions are dropped, none left → `ERR_PLAN_NOT_CREATED`.
  - K-9: at most one open plan. K-27: plan requests are rate-limited.
  - If the page closes while waiting, the plan is still saved and Today shows "pending approval".

### GET /api/plans/pending

The plan that waits for the user's decision (PL-4).

- **Who:** user, own plan only.
- **Request:** none.
- **Response:** `200` `{ "plan": <plan> }` with status `pending_approval` (same shape as above), or `{ "plan": null }`
  when no plan waits for approval (page: "Bu plan artık onay beklemiyor." box). Never an error for "none".

```json
{ "plan": null }
```

- **Errors:** ERR_UNAUTHENTICATED 401, ERR_FORBIDDEN 403, ERR_DB_CONNECTION 503.
- **Rules:** K-9, K-10 (dates are a preview until approval), K-11.

### POST /api/plans/:planId/approve

Approves the pending plan: it becomes `active`, day 1 = today, end date = day 28 (K-10, K-11).

- **Who:** user, the plan's owner only.
- **Request:** path `planId` (positive whole number); no body fields.
- **Response:** `200`

```json
{ "plan": { "id": 7, "status": "active", "startDate": "2027-03-22", "endDate": "2027-04-18" } }
```

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | The plan belongs to another user or does not exist (the same answer, so ids cannot be probed) |
| ERR_INVALID_INPUT | 400 | `planId` is not a positive whole number (`fields.planId`) |
| ERR_INVALID_STATE | 409 | The plan is not `pending_approval` (K-11), e.g. approved in another tab |

- **Rules:** K-11 only `pending_approval` can be approved; K-10 dates in Europe/Istanbul.

### POST /api/plans/:planId/reject

Rejects the pending plan: it becomes `terminated`; the user can ask for a new plan (K-9, K-11).

- **Who:** user, the plan's owner only.
- **Request:** path `planId`; no body fields.
- **Response:** `200`

```json
{ "plan": { "id": 7, "status": "terminated", "startDate": null, "endDate": null } }
```

- **Errors:** same table as approve.
- **Rules:** K-11 only `pending_approval` can be rejected; a rejected plan never started, so it is not listed in "Geçmiş planlar".

## Open points

- DECISION: a risky result is `200` with `outcome: "risky"`, not an error code — KAPSAM names no `ERR_` code for it; an
  answer the page shows as its own screen (PL-2) is data, not a failure.
- DECISION: `unassessable` because the survey is missing or invalid → `400 ERR_INVALID_INPUT` without `fields` (design PL-3a
  names that code); `unassessable` because a selected red flag matches no rule, or the rules cannot be read → `ERR_RULE_NOT_FOUND` (PL-3c). This is the plan *request* (K-5). In a *reassessment* (K-14) the same red-flag-without-rule case is not an error but the outcome `terminated_unassessable` (see reassessment.md).
- DECISION: another user's plan and an unknown plan id both answer `ERR_FORBIDDEN`, so ids cannot be probed (K-2 names `ERR_FORBIDDEN` for foreign data).
- DECISION: `mode` (`reps` / `timed`) is sent by the server; KAPSAM and the schema have no field that says which one an
  exercise is. İP-11a decides how it is derived (the sample data suggests: hold exercises, repetition limit ≤ 5, are `timed`).
- The video length ("Video 0:45") is not stored anywhere, so no field carries it; the page may read it from the video file.
- No `ERR_` code is new in this area.
