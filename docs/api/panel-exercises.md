# API: panel exercises (`/api/panel/exercises`)

Server: İP-15a · Page: İP-15b (XP-3, XP-7, XP-4) · Design: `design/ekranlar.md` § 14, § 15, § 16 · Contract:
`server/src/panel-exercises/contract.ts` (zod schemas and the exact examples below)

Conventions: JSON bodies; errors `{ "code": "ERR_…", "fields"?: { "<dot.path>": "required" | "invalid" | "too_small" | "too_big" } }`;
times ISO-8601 UTC; ids are numbers; the API returns keys and specialist content as stored, never UI text. Every
request needs the session cookie. Unknown body keys (`role`, `approved`, `version`, `userId` …) are dropped, never
read (K-2). People are shown as `displayName` ("Dr. Fzt. Elif Kara": title, first name, last name). Experts' and
admins' names are allowed here: approvals and edits keep their name (K-16, K-24). No user data exists in this area.

Common errors (every endpoint):

| Code | HTTP | When |
|------|------|------|
| `ERR_UNAUTHENTICATED` | 401 | no valid session |
| `ERR_PASSWORD_CHANGE_REQUIRED` | 403 | signed in with a temporary password; only `POST /api/auth/password` works (K-24) |
| `ERR_FORBIDDEN` | 403 | the role is `user`, or the endpoint says "expert only" and the caller is an admin |
| `ERR_INVALID_INPUT` | 400 | a query, path or body field breaks the limits (with `fields`) |

Exercise shape: an exercise has versions (K-16). "Current" is the highest version. A version is **approved** when it
is approved and "Onayı kaldır" was not used since (K-17). `measure` says which range the exercise has: a `reps`
exercise has a `reps` range and `duration: null`, a `duration` exercise has a `duration` range and `reps: null`; the sets range is
always there (K-8, KAPSAM § 6). In responses `reps` and `duration` are `{ "min", "max" }` or `null`.

### GET /api/panel/exercises

Who: expert, admin. XP-3 list.

Request (query):

| Field | Type / limit | Default |
|-------|--------------|---------|
| `q` | text ≤ 100, matches the name | none |
| `region` | `lower_back` · `neck` · `shoulder` · `knee` | all |
| `difficulty` | `easy` · `medium` · `hard` | all |
| `approval` | `all` · `pending` (current version not approved) · `approved` | `all` |
| `sort` / `order` | `name` · `updatedAt` / `asc` · `desc` | `name` / `asc` |
| `page` / `pageSize` | ≥ 1 / 1–50 | 1 / 20 |

Example query:

```json
{
  "approval": "pending",
  "page": 1,
  "pageSize": 20
}
```

Response 200 (`summary` counts the whole library, not the filtered rows):

```json
{
  "items": [
    {
      "id": 31,
      "name": "Duvarda omuz kaydırma",
      "region": "shoulder",
      "difficulty": "easy",
      "approved": false,
      "version": 4,
      "updatedAt": "2027-04-06T11:20:00.000Z"
    },
    {
      "id": 12,
      "name": "Köprü kurma",
      "region": "lower_back",
      "difficulty": "medium",
      "approved": true,
      "version": 2,
      "updatedAt": "2027-02-25T13:40:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 2,
  "summary": {
    "total": 128,
    "pending": 3
  }
}
```

Errors: common only.

Rules: K-16 (a version awaiting approval shows `approved: false`); `updatedAt` is when the current version was saved.

### GET /api/panel/exercises/options

Who: expert, admin. The chronic-condition list for the "Uygun olmadığı rahatsızlıklar" checkboxes (XP-4). Labels are
specialist content; the list is read-only (K-18). Declared before `/:id`.

Response 200:

```json
{
  "contraindications": [
    {
      "key": "lumbar_disc_herniation",
      "label": "Bel fıtığı"
    },
    {
      "key": "cervical_disc_herniation",
      "label": "Boyun fıtığı"
    },
    {
      "key": "osteoporosis",
      "label": "Kemik erimesi (osteoporoz)"
    },
    {
      "key": "rheumatoid_arthritis",
      "label": "Romatoid artrit"
    }
  ]
}
```

### GET /api/panel/exercises/:id

Who: expert, admin. XP-7 detail and the data XP-4 edits.

Request: path `id` (number). Query `version` (optional whole number ≥ 1): read that version instead of the current
one (the "3. sürümü yeni sekmede aç" link of the conflict box).

Response 200 (approved current version, XP-7a):

```json
{
  "id": 12,
  "version": 2,
  "currentVersion": 2,
  "name": "Köprü kurma",
  "region": "lower_back",
  "difficulty": "medium",
  "description": "Sırtüstü yatarak kalçayı yukarı kaldırıp indirerek bel ve kalça kaslarını güçlendirir.",
  "steps": "Sırtüstü yatın, dizlerinizi bükün.\nAyaklarınız kalça genişliğinde yerde olsun.\nKalçanızı omuzlarınızla aynı hizaya gelene kadar kaldırın.\nBir saniye bekleyip yavaşça indirin.",
  "videoUrl": "/videolar/kopru-kurma.mp4",
  "measure": "reps",
  "sets": {
    "min": 2,
    "max": 3
  },
  "reps": {
    "min": 8,
    "max": 15
  },
  "duration": null,
  "contraindications": [
    {
      "key": "lumbar_disc_herniation",
      "label": "Bel fıtığı"
    }
  ],
  "approval": {
    "approved": true,
    "approvalRemoved": false,
    "approvedBy": {
      "displayName": "Dr. Fzt. Elif Kara"
    },
    "approvedAt": "2027-02-26T08:15:00.000Z"
  },
  "lastApproved": null,
  "savedBy": {
    "displayName": "Dr. Fzt. Elif Kara"
  },
  "savedAt": "2027-02-25T13:40:00.000Z",
  "activePlans": [
    {
      "version": 2,
      "count": 14
    }
  ]
}
```

Response 200 for a version awaiting approval (XP-7b): `approval.approved` is `false`, `lastApproved` names the newest
approved version, `activePlans` still counts plans on the older approved version:

```json
{
  "id": 31,
  "version": 4,
  "currentVersion": 4,
  "name": "Duvarda omuz kaydırma",
  "region": "shoulder",
  "difficulty": "easy",
  "description": "Elleri duvarda yukarı kaydırarak omuz hareket açıklığını artırır.",
  "steps": "Duvara dönük durun.\nAvuçlarınızı omuz hizasında duvara koyun.\nEllerinizi yavaşça yukarı kaydırın.\nAğrı olmayan yerde durup geri inin.",
  "videoUrl": "/videolar/duvarda-omuz-kaydirma.mp4",
  "measure": "reps",
  "sets": {
    "min": 2,
    "max": 3
  },
  "reps": {
    "min": 8,
    "max": 12
  },
  "duration": null,
  "contraindications": [],
  "approval": {
    "approved": false,
    "approvalRemoved": false,
    "approvedBy": null,
    "approvedAt": null
  },
  "lastApproved": {
    "version": 3,
    "approvedBy": {
      "displayName": "Dr. Fzt. Elif Kara"
    },
    "approvedAt": "2027-03-02T09:00:00.000Z"
  },
  "savedBy": {
    "displayName": "Kerem Aydın"
  },
  "savedAt": "2027-04-06T11:20:00.000Z",
  "activePlans": [
    {
      "version": 3,
      "count": 5
    }
  ]
}
```

When approval was removed: `approval.approvalRemoved: true`, `approved: false`; `activePlans` is then the number of
locked plans (K-17). `activePlans` lists only active (not ended) plans, grouped by the exercise version they use;
empty array when none.

`currentVersion` is the exercise's highest version; `version` is the one shown.

**An older version** (`?version=N`, N below `currentVersion`): `approval` describes that version's own row
(`approved` is true only if that version was approved and approval was not removed since; `approvedBy` /
`approvedAt` are its own approver and time, `null` when it was never approved). Approval removal belongs to the
whole exercise, so while `approvalRemoved` is true every version reads `approved: false`. `lastApproved` is the
newest version of the exercise that was ever approved, whichever version is shown (it can be the shown version
itself); it is `null` when no version was ever approved, or when the shown version is approved and current.
`activePlans` always covers the whole exercise, not only the shown version. Nothing on an older version can be
approved or edited: those endpoints work on the current version.

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_NOT_FOUND` | 404 | no such exercise, or no such `version` |

Rules: K-16 (plans keep their version), K-17 (lock).

### POST /api/panel/exercises

Who: expert, admin. XP-4b: a new exercise. It starts as version 1, unapproved (K-16), and enters no plan until an
expert approves it.

Request (body; limits from KAPSAM § 6):

| Field | Type / limit |
|-------|--------------|
| `name` | text, trimmed, 1–100 |
| `region` | `lower_back` · `neck` · `shoulder` · `knee` |
| `difficulty` | `easy` · `medium` · `hard` |
| `description` | text, trimmed, 1–2000 |
| `steps` | text, trimmed, 1–10000; one step per line |
| `videoUrl` | a path on our own server, `/videolar/<name>.mp4` (name: lowercase letters, digits, single hyphens; no outside address), ≤ 500; required (an exercise without a video cannot be saved) |
| `measure` | `reps` · `duration`; required |
| `sets`, `reps`, `duration` | each `{ "min", "max" }`, whole numbers ≥ 1, `min ≤ max`; sets ≤ 999, reps ≤ 999, duration (seconds) ≤ 3600. `sets` and the range named by `measure` are required (a missing one is `required`, e.g. `duration: required` for a `duration` exercise; an explicit `null` there is `invalid`); the other range is left out or `null`. A range sent for the unused measure is ignored and stored as null |
| `contraindications` | array of chronic-condition keys from `GET /options`, each key once (a duplicate is `invalid`); `[]` = "Hiçbiri"; an unknown key is `invalid` |

`min > max` marks `<range>.min` and `<range>.max` as `invalid`.

```json
{
  "name": "Kapı aralığında göğüs esnetme",
  "region": "shoulder",
  "difficulty": "easy",
  "description": "Kapı aralığında göğüs kaslarını esneterek omuz duruşunu rahatlatır.",
  "steps": "Kapı aralığında durun.\nİki kolunuzu kapı pervazına dayayın.\nGöğsünüzü hafifçe öne verin ve bekleyin.",
  "videoUrl": "/videolar/kapi-gogus-esnetme.mp4",
  "measure": "duration",
  "sets": {
    "min": 2,
    "max": 3
  },
  "duration": {
    "min": 20,
    "max": 40
  },
  "contraindications": [
    "osteoporosis"
  ]
}
```

Response 201: the created exercise, same shape as `GET /:id` (version 1, `approval.approved: false`).

Errors: common only (`fields` keys are the dot paths above, e.g. `videoUrl`, `sets.max`, `contraindications`).

Rules: K-16, KAPSAM § 6 (video URL), K-8 (limits are the plan's outer limits).

### PUT /api/panel/exercises/:id

Who: expert, admin. XP-4a: saves the edit as the next version, awaiting approval (K-16), even when the edited version
was approved. The old version stays; plans keep it.

Request: path `id`; body = the POST body plus `baseVersion` (whole number ≥ 1): the version the form was opened on.
It is only compared with the current version, never written.

```json
{
  "name": "Köprü kurma",
  "region": "lower_back",
  "difficulty": "medium",
  "description": "Sırtüstü yatarak kalçayı yukarı kaldırıp indirerek bel ve kalça kaslarını güçlendirir.",
  "steps": "Sırtüstü yatın, dizlerinizi bükün.\nKalçanızı omuzlarınızla aynı hizaya gelene kadar kaldırın.\nBir saniye bekleyip yavaşça indirin.",
  "videoUrl": "/videolar/kopru-kurma.mp4",
  "measure": "reps",
  "sets": {
    "min": 2,
    "max": 3
  },
  "reps": {
    "min": 8,
    "max": 15
  },
  "contraindications": [
    "lumbar_disc_herniation"
  ],
  "baseVersion": 2
}
```

Response 200: the saved exercise (the new version, same shape as `GET /:id`).

Version conflict: when `baseVersion` is not the current version, nothing is saved and the answer is 409 (XP-4f).
The page keeps what was typed and shows who saved which version and when, with a link to
`GET /:id?version=<currentVersion>`. "Yine de kaydet" sends the same body again with `baseVersion` set to
`conflict.currentVersion`; it then saves as the next version (current + 1) and replaces the other person's version as
the current one:

```json
{
  "code": "ERR_VERSION_CONFLICT",
  "conflict": {
    "currentVersion": 3,
    "savedBy": {
      "displayName": "Kerem Aydın"
    },
    "savedAt": "2027-04-07T06:41:00.000Z"
  }
}
```

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_VERSION_CONFLICT` | 409 | `baseVersion` differs from the current version (answer carries `conflict`) |
| `ERR_NOT_FOUND` | 404 | no such exercise |

Rules: K-16 (every edit raises the version by one; version conflict; starts unapproved), K-2 (version only compared).

### POST /api/panel/exercises/:id/approve

Who: **expert only** (an admin gets `ERR_FORBIDDEN`; their own edits can be approved, K-16). XP-7 "Onayla".

Request: body `{ "baseVersion": <number> }`, the version the expert read. Approves the current version, stores
approver and time, and clears "approval removed" (unlocks plans, K-17). It is also allowed **after "Onayı kaldır"**
(`approvalRemoved: true`), even when the current version was approved before the removal: the new approval
overwrites `approvedBy` and `approvedAt` of that version with the new approver and time and unlocks the plans.
While approval is removed, `approvedBy` / `approvedAt` still show the earlier approval of that version.

```json
{
  "baseVersion": 4
}
```

Response 200: the exercise, same shape as `GET /:id` (`approval.approved: true`).

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_VERSION_CONFLICT` | 409 | a newer version was saved after the expert opened the page; nothing is approved (same `conflict` answer) |
| `ERR_INVALID_STATE` | 409 | the current version is approved and approval was not removed (nothing to approve) |
| `ERR_NOT_FOUND` | 404 | no such exercise |

### POST /api/panel/exercises/:id/remove-approval

Who: **expert only**. XP-7 "Onayı kaldır". No body.

Effect: the exercise enters no new plan and is locked in existing plans (K-17); a later "Onayla" unlocks. The version
number does not change. The current version's `approvedBy` / `approvedAt` stay as history.

DECISION: "Onayı kaldır" is allowed also while a newer version awaits approval (the current version is not approved
but an older version was): it locks the exercise in active plans at once (the older approved version no longer
counts), the safe side; KAPSAM silent.

Response 200: the exercise (`approval.approved: false`, `approval.approvalRemoved: true`).

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_INVALID_STATE` | 409 | no version was ever approved, or approval is already removed (nothing to remove) |
| `ERR_NOT_FOUND` | 404 | no such exercise |

There is no delete endpoint: exercises are never deleted (K-16).

## New error codes in this area

| Code | HTTP | Named in KAPSAM |
|------|------|-----------------|
| `ERR_VERSION_CONFLICT` | 409 | yes (K-16); the answer carries `conflict` next to `code` |

`ERR_VERSION_CONFLICT` and the extension of the error class (`AppError`) that carries the extra `conflict` field belong
to **İP-15a** (`server/src/errors/codes/panel-exercises.ts`); İP-16a (`panel-rules`) only uses them.
`ERR_PASSWORD_CHANGE_REQUIRED` (listed above) is new too and is defined in `admin.md`.

## Open points

- DECISION: `measure` (reps or duration) is stored with the version. `ExerciseVersion` has no such column today:
  İP-15a adds a migration (`measure`, default `reps` for existing rows). KAPSAM silent; chosen over deriving it.
  İP-51a (Fehmi, 2026-12-11): the range of the unused measure is NULL (migration `0012` emptied it for existing rows).
- DECISION: a range sent for the measure the exercise does not use is ignored and stored as null, not rejected (İP-51a);
  KAPSAM § 6 says the other range stays empty and is silent on a client that still sends it.
- DECISION: upper caps (sets and reps ≤ 999, duration ≤ 3600 s, steps ≤ 10000 characters). KAPSAM § 6 has no caps.
- DECISION: `approve` carries `baseVersion` and refuses a newer, unseen version (stricter than K-16 asks).
- DECISION: `remove-approval` and `approve` are separate POST routes; "Yine de kaydet" is a repeat of PUT with the new
  `baseVersion`, no `force` flag.
- `activePlans` counts plans in status `active`, `suspended` or `under_review` (not `pending_approval` and not ended
  ones); the page only shows the numbers.
- `savedBy` is null for seeded sample exercises (no creator).
