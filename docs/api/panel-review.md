# API: panel plan review (`/api/panel/plans`)

Server: İP-17a · Page: İP-17b (XP-1, XP-2) · Design: `design/ekranlar.md` § 20, § 21 · Contract:
`server/src/panel-review/contract.ts` (zod schemas and the exact examples below)

Conventions: as in `panel-exercises.md` (JSON; error shape `{ "code", "fields"? }`; ISO-8601 UTC times; calendar days
`YYYY-MM-DD` in Europe/Istanbul; keys, never UI text; unknown body keys are dropped, K-2).

**Anonymity (K-19):** no answer of this area holds a user's name, email or birth date, or anything that identifies
the user beyond the user code. A plan is named by `userCode` ("K-0042", a string). Only the names of **experts and
admins** appear (`displayName`, e.g. in decisions): their decisions keep their name (K-24). The age is the number
saved in the survey, never a date.

Common errors (every endpoint):

| Code | HTTP | When |
|------|------|------|
| `ERR_UNAUTHENTICATED` | 401 | no valid session |
| `ERR_PASSWORD_CHANGE_REQUIRED` | 403 | temporary password not yet replaced (K-24) |
| `ERR_FORBIDDEN` | 403 | the role is `user` (K-2) |
| `ERR_INVALID_INPUT` | 400 | a query, path or body field breaks its limit (with `fields`) |

### GET /api/panel/plans

Who: expert, admin. XP-1 list of every user's plans, anonymised.

Request (query):

| Field | Type / limit | Default |
|-------|--------------|---------|
| `q` | text ≤ 10; matches the user code ("K-0042" or "42") | none |
| `region` | `lower_back` · `neck` · `shoulder` · `knee`; plans that include the region | all |
| `status` | `pending_approval` · `active` · `suspended` · `under_review` · `completed` · `terminated` | all |
| `review` | `all` · `unreviewed` (no decision yet) · `not_suitable` · `suitable`, by each plan's **latest** decision of any expert | `all` |
| `sort` / `order` | `createdAt` · `userCode` / `asc` · `desc` | `createdAt` / `desc` |
| `page` / `pageSize` | ≥ 1 / 1–50 | 1 / 20 |

The page opens with `review=unreviewed` (XP-1 opens filtered to "İncelenmedi", Fehmi 2026-12-10); the API default is
`all`, so "Bütün planları göster" simply sends `review=all` or leaves it out.

```json
{
  "review": "unreviewed",
  "sort": "createdAt",
  "order": "desc",
  "page": 1,
  "pageSize": 20
}
```

Response 200 (`summary` counts every plan, ignoring the filters; `progress` is `null` while the plan has not started;
`latestDecision` is the newest decision of any expert, `null` = "İncelenmedi"; `percent` is a rounded whole number):

```json
{
  "items": [
    {
      "planId": 57,
      "userCode": "K-0057",
      "regions": [
        "shoulder",
        "knee"
      ],
      "status": "pending_approval",
      "createdAt": "2027-04-07T06:12:00.000Z",
      "progress": null,
      "latestDecision": null
    },
    {
      "planId": 42,
      "userCode": "K-0042",
      "regions": [
        "lower_back",
        "neck"
      ],
      "status": "active",
      "createdAt": "2027-03-22T08:30:00.000Z",
      "progress": {
        "done": 7,
        "total": 12,
        "percent": 58
      },
      "latestDecision": null
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 2,
  "summary": {
    "total": 37,
    "unreviewed": 6,
    "notSuitable": 3
  }
}
```

Errors: common only.

Rules: K-19 (user code only; one decision per expert; the list shows the latest). Progress counts plan items
done / planned and leaves locked items out (K-17).

### GET /api/panel/plans/:planId

Who: expert, admin. XP-2 plan review. Path `planId` (number).

Response 200: the plan as the user got it. The example is shortened to the exercises of days 1, 3 and 5; a real plan
holds as many items as were built, always in **4 weeks of 7 days** (a day without items is a rest day). `date` is
`null` for every day until the user approved the plan (status `pending_approval`; then `startDate`, `endDate`,
`progress` and `lastMarkedAt` are `null` too). `survey` is the survey the plan was built from (K-19), not a newer one.
`decisions` lists every expert's current decision, newest first; `mine` marks the caller's own (never for an admin).
Per item: `sets` is a number; of `reps` and `durationSeconds` only the one of the exercise's measure is a number, the other is `null` (K-8). `done` with `pain`, `difficulty` and `note` from the user's feedback (`null` when not done or empty);
`locked: true` shows "Bu egzersiz uzman incelemesinde…" (K-17) and is not counted in `progress`.

```json
{
  "planId": 42,
  "userCode": "K-0042",
  "status": "active",
  "regions": [
    "lower_back",
    "neck"
  ],
  "createdAt": "2027-03-22T08:30:00.000Z",
  "startDate": "2027-03-22",
  "endDate": "2027-04-18",
  "progress": {
    "done": 7,
    "total": 12,
    "percent": 58
  },
  "lastMarkedAt": "2027-04-05T16:10:00.000Z",
  "suspension": null,
  "weeks": [
    {
      "week": 1,
      "days": [
        {
          "day": 1,
          "date": "2027-03-22",
          "items": [
            {
              "planExerciseId": 101,
              "exercise": {
                "id": 12,
                "name": "Köprü kurma",
                "version": 2
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": true,
              "markedAt": "2027-03-22T16:10:00.000Z",
              "pain": 2,
              "difficulty": 3,
              "note": null
            }
          ]
        },
        {
          "day": 2,
          "date": "2027-03-23",
          "items": []
        },
        {
          "day": 3,
          "date": "2027-03-24",
          "items": [
            {
              "planExerciseId": 102,
              "exercise": {
                "id": 12,
                "name": "Köprü kurma",
                "version": 2
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": true,
              "markedAt": "2027-03-24T16:10:00.000Z",
              "pain": 2,
              "difficulty": 3,
              "note": null
            }
          ]
        },
        {
          "day": 4,
          "date": "2027-03-25",
          "items": []
        },
        {
          "day": 5,
          "date": "2027-03-26",
          "items": [
            {
              "planExerciseId": 103,
              "exercise": {
                "id": 12,
                "name": "Köprü kurma",
                "version": 2
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": true,
              "markedAt": "2027-03-26T16:10:00.000Z",
              "pain": 2,
              "difficulty": 3,
              "note": null
            }
          ]
        },
        {
          "day": 6,
          "date": "2027-03-27",
          "items": []
        },
        {
          "day": 7,
          "date": "2027-03-28",
          "items": []
        }
      ]
    },
    {
      "week": 2,
      "days": [
        {
          "day": 1,
          "date": "2027-03-29",
          "items": [
            {
              "planExerciseId": 104,
              "exercise": {
                "id": 12,
                "name": "Köprü kurma",
                "version": 2
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": true,
              "markedAt": "2027-03-29T16:10:00.000Z",
              "pain": 2,
              "difficulty": 3,
              "note": null
            }
          ]
        },
        {
          "day": 2,
          "date": "2027-03-30",
          "items": []
        },
        {
          "day": 3,
          "date": "2027-03-31",
          "items": [
            {
              "planExerciseId": 105,
              "exercise": {
                "id": 12,
                "name": "Köprü kurma",
                "version": 2
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": true,
              "markedAt": "2027-03-31T16:10:00.000Z",
              "pain": 2,
              "difficulty": 3,
              "note": "Son setlerde belimde hafif çekilme oldu."
            }
          ]
        },
        {
          "day": 4,
          "date": "2027-04-01",
          "items": []
        },
        {
          "day": 5,
          "date": "2027-04-02",
          "items": [
            {
              "planExerciseId": 106,
              "exercise": {
                "id": 27,
                "name": "Boyun döndürme",
                "version": 1
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": true,
              "markedAt": "2027-04-02T16:10:00.000Z",
              "pain": 2,
              "difficulty": 3,
              "note": null
            }
          ]
        },
        {
          "day": 6,
          "date": "2027-04-03",
          "items": []
        },
        {
          "day": 7,
          "date": "2027-04-04",
          "items": []
        }
      ]
    },
    {
      "week": 3,
      "days": [
        {
          "day": 1,
          "date": "2027-04-05",
          "items": [
            {
              "planExerciseId": 107,
              "exercise": {
                "id": 12,
                "name": "Köprü kurma",
                "version": 2
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": true,
              "markedAt": "2027-04-05T16:10:00.000Z",
              "pain": 2,
              "difficulty": 3,
              "note": null
            }
          ]
        },
        {
          "day": 2,
          "date": "2027-04-06",
          "items": []
        },
        {
          "day": 3,
          "date": "2027-04-07",
          "items": [
            {
              "planExerciseId": 108,
              "exercise": {
                "id": 12,
                "name": "Köprü kurma",
                "version": 2
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": false,
              "markedAt": null,
              "pain": null,
              "difficulty": null,
              "note": null
            }
          ]
        },
        {
          "day": 4,
          "date": "2027-04-08",
          "items": []
        },
        {
          "day": 5,
          "date": "2027-04-09",
          "items": [
            {
              "planExerciseId": 109,
              "exercise": {
                "id": 12,
                "name": "Köprü kurma",
                "version": 2
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": false,
              "markedAt": null,
              "pain": null,
              "difficulty": null,
              "note": null
            }
          ]
        },
        {
          "day": 6,
          "date": "2027-04-10",
          "items": []
        },
        {
          "day": 7,
          "date": "2027-04-11",
          "items": []
        }
      ]
    },
    {
      "week": 4,
      "days": [
        {
          "day": 1,
          "date": "2027-04-12",
          "items": [
            {
              "planExerciseId": 110,
              "exercise": {
                "id": 12,
                "name": "Köprü kurma",
                "version": 2
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": false,
              "markedAt": null,
              "pain": null,
              "difficulty": null,
              "note": null
            }
          ]
        },
        {
          "day": 2,
          "date": "2027-04-13",
          "items": []
        },
        {
          "day": 3,
          "date": "2027-04-14",
          "items": [
            {
              "planExerciseId": 111,
              "exercise": {
                "id": 12,
                "name": "Köprü kurma",
                "version": 2
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": false,
              "markedAt": null,
              "pain": null,
              "difficulty": null,
              "note": null
            }
          ]
        },
        {
          "day": 4,
          "date": "2027-04-15",
          "items": []
        },
        {
          "day": 5,
          "date": "2027-04-16",
          "items": [
            {
              "planExerciseId": 112,
              "exercise": {
                "id": 27,
                "name": "Boyun döndürme",
                "version": 1
              },
              "sets": 2,
              "reps": 10,
              "durationSeconds": null,
              "locked": false,
              "done": false,
              "markedAt": null,
              "pain": null,
              "difficulty": null,
              "note": null
            }
          ]
        },
        {
          "day": 6,
          "date": "2027-04-17",
          "items": []
        },
        {
          "day": 7,
          "date": "2027-04-18",
          "items": []
        }
      ]
    }
  ],
  "survey": {
    "savedAt": "2027-03-22T08:20:00.000Z",
    "age": 52,
    "heightCm": 165,
    "weightKg": 72,
    "activityLevel": "low",
    "painRegions": [
      "lower_back",
      "neck"
    ],
    "chronicConditions": [],
    "redFlags": [],
    "recentSurgery": false,
    "traumaHistory": false
  },
  "decisions": [
    {
      "decision": "suitable",
      "note": "Dozlar kademeli artıyor; bel ve boyun dengeli.",
      "decidedAt": "2027-04-07T06:40:00.000Z",
      "expert": {
        "displayName": "Dr. Fzt. Elif Kara"
      },
      "mine": true
    },
    {
      "decision": "not_suitable",
      "note": null,
      "decidedAt": "2027-03-30T11:00:00.000Z",
      "expert": {
        "displayName": "Fzt. Deniz Uçar"
      },
      "mine": false
    }
  ]
}
```

While the plan is `suspended`, `suspension` says what stopped it (otherwise `null`):

```json
{
  "day": "2027-04-06",
  "exerciseName": "Boyun yana esnetme",
  "pain": 8,
  "difficulty": 5,
  "painThreshold": 7,
  "difficultyThreshold": 9
}
```

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_NOT_FOUND` | 404 | no such plan (also a deleted user's plan, K-22) |

### PUT /api/panel/plans/:planId/decision

Who: **expert only** (an admin gets `ERR_FORBIDDEN`). XP-2 "Kararı kaydet" and "Kaydet" after "Kararı değiştir".

Saves the caller's one decision for the plan, or replaces it (an expert has one decision per plan and may change it,
K-19). `decidedAt` becomes the time of the save. The decision never changes the plan, and the user never sees it.
Allowed for a plan in any status, including `pending_approval`.

Request (body): `decision` (`suitable` · `not_suitable`, required), `note` (optional text ≤ 500 characters, counted as code points: an emoji is one; empty = no note).

```json
{
  "decision": "suitable",
  "note": "Dozlar kademeli artıyor; bel ve boyun dengeli."
}
```

Response 200: every expert's current decision, newest first (the card shows `mine`, the list below it the others):

```json
{
  "decisions": [
    {
      "decision": "suitable",
      "note": "Dozlar kademeli artıyor; bel ve boyun dengeli.",
      "decidedAt": "2027-04-07T06:40:00.000Z",
      "expert": {
        "displayName": "Dr. Fzt. Elif Kara"
      },
      "mine": true
    },
    {
      "decision": "not_suitable",
      "note": null,
      "decidedAt": "2027-03-30T11:00:00.000Z",
      "expert": {
        "displayName": "Fzt. Deniz Uçar"
      },
      "mine": false
    }
  ]
}
```

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_INVALID_INPUT` | 400 | `decision` missing or unknown (`fields.decision`), note over 500 (`fields.note: too_big`) |
| `ERR_NOT_FOUND` | 404 | no such plan |

Rules: K-19, KAPSAM § 6 (note ≤ 500).

## New error codes in this area

None (`ERR_PASSWORD_CHANGE_REQUIRED` is defined in `admin.md`).

## Open points

- DECISION: the user code is `"K-" + the user's id padded to 4 digits`, the same for every plan of that user; the
  server may use another stable mapping, the page treats it as an opaque string. KAPSAM names the format only.
- DECISION: `q` matches the user code only (KAPSAM: "Kullanıcı kodu ara"); sorting is limited to `createdAt` and
  `userCode` (the design only names the "Oluşturuldu" default).
- DECISION: `percent` is a rounded whole number (design shows "%51").
- The weeks and items shape is this area's own; the user-side plan contract (İP-46) may differ in names. The server
  package maps both from the same tables.
- `suspension.painThreshold` / `difficultyThreshold` are the thresholds stored with the suspension record at the moment of
  suspension (İP-23a), not the plan's rule version and not the version in force today, so the box says what really
  suspended it (K-13).
