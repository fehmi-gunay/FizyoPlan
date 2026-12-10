# API: profile, my data, account deletion

Server: İP-35a · Page: İP-35b · Design: ekranlar.md § 28 ST-1, § 30 ST-3 (§ 29 ST-2 Ayarlar needs no API: theme and font size are stored in the browser)
Prefix: `/api/profile` · Schemas and exact JSON examples: `server/src/profile/contract.ts` (`examples`)

Common: session cookie required (`ERR_UNAUTHENTICATED` 401); role `user` only — experts and admins answer `ERR_FORBIDDEN`
403 on every endpoint here (no profile screen in their panels; they cannot delete themselves, K-22); own data only
(K-2). Sign-out is `POST /api/auth/signout` (not here). The survey itself is read and written by the survey API
(`GET /api/surveys/current`, `POST /api/surveys`); the profile shows a copy of the newest one. Dates `YYYY-MM-DD`
(Europe/Istanbul), times ISO-8601 UTC. The doc shows no real password value: `<password>` stands for what the user typed.

### GET /api/profile

ST-1 data: personal information, the newest survey, the SUS card state.

- **Who:** user, own data.
- **Request:** none.
- **Response:** `200`

```json
{
  "user": {
    "firstName": "Ayşe",
    "lastName": "Yılmaz",
    "email": "ayse.yilmaz@ornek.com",
    "birthDate": "1974-05-14",
    "age": 52,
    "createdAt": "2027-03-22T07:00:00.000Z"
  },
  "survey": {
    "id": 31,
    "createdAt": "2027-03-22T07:02:00.000Z",
    "age": 52,
    "heightCm": 165,
    "weightKg": 72,
    "activityLevel": "low",
    "painRegions": ["lower_back", "neck"],
    "chronicConditions": [],
    "redFlags": [],
    "recentSurgery": false,
    "traumaHistory": false
  },
  "sus": { "status": "offered", "snoozedUntil": null, "answeredAt": null }
}
```

- `user.createdAt` is "Üyelik"; `age` is today's age from the birth date.
- `survey`: the newest survey, or `null` (the card shows "Henüz sağlık anketi doldurmadınız."). `chronicConditions` and
  `redFlags` hold `{ "key", "label" }` entries (labels are specialist content, as stored); an empty list is shown as "Yok"
  ("Hiçbiri", K-3). `weightKg` has at most one decimal. The page maps `activityLevel` and `painRegions` keys to Turkish text.
- `sus`: the SUS state of `docs/api/sus.md` (`status`, `snoozedUntil`, `answeredAt`). The page shows the SUS card unless `status` is `not_offered`.

- **Errors:** ERR_UNAUTHENTICATED 401, ERR_FORBIDDEN 403, ERR_DB_CONNECTION 503.
- **Rules:** K-2 own data; K-21 the card; no score.

### PATCH /api/profile

Changes the name (ST-1b "Kaydet").

- **Who:** user, own name only.
- **Request:** body

| Field | Type | Limits |
|-------|------|--------|
| `firstName` | string | required, 1-50 characters after trimming (KAPSAM § 6) |
| `lastName` | string | required, 1-50 characters after trimming |

```json
{ "firstName": "Ayşe", "lastName": "Yılmaz" }
```

Email and birth date cannot be changed; any other key (`email`, `birthDate`, `role`, …) is dropped (K-2).

- **Response:** `200`

```json
{ "user": { "firstName": "Ayşe", "lastName": "Yılmaz" } }
```

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | The role is not `user` |
| ERR_INVALID_INPUT | 400 | `fields.firstName` / `fields.lastName`: `required` (missing), `too_small` (empty after trimming), `too_big` (over 50) |

- **Rules:** KAPSAM § 6 name limits; K-2.

### GET /api/profile/data

ST-3: everything stored about the user (İG-09), in sections. No file download.

- **Who:** user, own data.
- **Request:** none. No paging: the page folds old days itself.
- **Response:** `200`

```json
{
  "account": {
    "firstName": "Ayşe",
    "lastName": "Yılmaz",
    "email": "ayse.yilmaz@ornek.com",
    "birthDate": "1974-05-14",
    "createdAt": "2027-03-22T07:00:00.000Z",
    "kvkkConsentAt": "2027-03-22T07:02:00.000Z",
    "lastSignInAt": "2027-04-07T06:28:00.000Z"
  },
  "surveys": [
    {
      "id": 31,
      "createdAt": "2027-03-22T07:02:00.000Z",
      "age": 52,
      "heightCm": 165,
      "weightKg": 72,
      "activityLevel": "low",
      "painRegions": ["lower_back", "neck"],
      "chronicConditions": [{ "key": "osteoporosis", "label": "Osteoporoz" }],
      "redFlags": [],
      "recentSurgery": false,
      "traumaHistory": false
    }
  ],
  "plans": [
    { "id": 7, "status": "active", "startDate": "2027-03-22", "endDate": "2027-04-18", "doneCount": 41, "totalCount": 80, "percent": 51, "viewable": true },
    { "id": 6, "status": "terminated", "startDate": null, "endDate": null, "doneCount": 0, "totalCount": 0, "percent": 0, "viewable": false }
  ],
  "marks": [
    { "date": "2027-04-07", "items": [{ "planExerciseId": 7048, "exerciseName": "Kedi-deve esnetmesi", "pain": 2, "difficulty": 3, "note": null }] },
    { "date": "2027-04-06", "items": [{ "planExerciseId": 7045, "exerciseName": "Köprü kurma", "pain": 3, "difficulty": 4, "note": "Son setlerde belimde hafif çekilme oldu." }] }
  ],
  "susAnswers": null,
  "susAnsweredAt": null
}
```

- `account`: "Açık rıza" = `kvkkConsentAt` (always set: sign-up needs consent); "Son giriş" = `lastSignInAt` (`null` when none is recorded).
- `surveys`: every survey, newest first, each with all answers and the age at that time (same shape as `survey` above).
- `plans`: every plan, newest first, with counts (locked exercises left out, K-17). `startDate` / `endDate` are `null` for a plan that was never approved (rejected). `viewable` is true when the plan can be opened read-only (`GET /api/reassessment/my-plan` for an open plan, `GET /api/reassessment/plans/:planId` for a finished one: PL-5a / PL-5f) and false for a never-started plan: the page shows no "Planı gör" link then.
- `marks`: marked exercises grouped by day, newest day first; the note is as typed (`null` when none).
- `susAnswers`: the ten answers in item order, or `null` while not answered; `susAnsweredAt` the time. **Never a score** (K-21).

- **Errors:** ERR_UNAUTHENTICATED 401, ERR_FORBIDDEN 403, ERR_DB_CONNECTION 503.
- **Rules:** İG-09 all own data; K-2 own data only; K-26 health data is shown to its owner here only, never written to logs.

### POST /api/profile/delete

"Hesabımı kalıcı olarak sil" (ST-3b). `POST` and not `DELETE` because the password travels in the body.

- **Who:** user, own account. Expert and admin accounts cannot delete themselves (K-22).
- **Request:** body

| Field | Type | Limits |
|-------|------|--------|
| `password` | string | required, not empty; checked against the account, never stored or logged |

```json
{ "password": "<password>" }
```

- **Response:** `204 No Content`, no body. In one transaction the user, all surveys, plans, plan exercises, feedback,
  progress records, the SUS answer and reset codes are deleted; in the sign-in logs the user becomes "silinmiş kullanıcı"
  (`subject = 'deleted_user'`, `user_id` NULL). The session cookie is cleared. Backups are cleaned in the next backup cycle.

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | The role is `expert` or `admin` (K-22) |
| ERR_INVALID_INPUT | 400 | `fields.password`: `required` (missing), `too_small` (empty) |
| ERR_INVALID_CREDENTIALS | 401 | The password is wrong (page: "Şifre yanlış. Tekrar deneyin.", dialog stays open) |
| ERR_RATE_LIMITED | 429 | Too many wrong passwords (page: the warning box of AU-2c) |
| ERR_DB_CONNECTION | 503 | Nothing was deleted (one transaction) |

- **Rules:** K-22 password confirmation, everything deleted at once, sign-in logs "silinmiş kullanıcı", session ends, experts and admins cannot; K-25 the deletion itself keeps no health data; K-27.

## Open points

- DECISION: all profile endpoints are users only; experts and admins get `ERR_FORBIDDEN` (their panels have no profile page in the design; ST-2 settings need no API).
- DECISION: deletion is `POST /api/profile/delete`, not `DELETE` with a body (proxies and clients may drop a `DELETE` body).
- DECISION: a wrong password on deletion answers `ERR_INVALID_CREDENTIALS` 401 (existing code), and wrong attempts are rate-limited with `ERR_RATE_LIMITED` (the design ST-3 names a "çok deneme" box; K-27 does not list deletion — same limiter as sign-in is suggested). The web must not treat this 401 as "session ended": the code tells it apart from `ERR_UNAUTHENTICATED`.
- DECISION: `GET /api/profile/data` returns everything in one answer without paging (design: "uzun liste kesilmez"); a user with many marks gets a larger answer.
- No `ERR_` code is new in this area.
