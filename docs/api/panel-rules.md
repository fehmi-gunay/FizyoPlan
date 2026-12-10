# API: panel clinical rules (`/api/panel/rules`)

Server: İP-16a · Page: İP-16b (XP-5, XP-8, XP-6) · Design: `design/ekranlar.md` § 22, § 23, § 24 · Contract:
`server/src/panel-rules/contract.ts` (zod schemas and the exact examples below)

Conventions: as in `panel-exercises.md` (JSON; error shape `{ "code", "fields"? }`; ISO-8601 UTC times; `displayName`
for experts and admins; no UI text, only specialist content as stored; unknown body keys are dropped, K-2). No user
data exists in this area.

Common errors (every endpoint): `ERR_UNAUTHENTICATED` 401 (no session) · `ERR_PASSWORD_CHANGE_REQUIRED` 403 (temporary
password not yet replaced, K-24) · `ERR_FORBIDDEN` 403 (role `user`, or "expert only" and the caller is an admin) ·
`ERR_INVALID_INPUT` 400 (a field breaks its limit, with `fields`).

Rule model (K-18): a rule is identified by its `ruleKey` and has versions; an edit saves the next version, awaiting
approval. The version in force is the newest **approved** version, or the newest draft while none is approved. The
type never changes, rules are never deleted, there is no "remove approval". There is one `threshold` rule
(`threshold.default`) and one `red_flag` rule per symptom of the list; a rule made in the panel is an
`intensity_limit`.

### GET /api/panel/rules

Who: expert, admin. XP-5 list, grouped by type, plus the read-only lists ("Listeler").

Request (query): `q` (text ≤ 100, matches the description), `approval` (`all` · `pending` = the newest version is not
approved · `approved`; default `all`). No paging.

```json
{
  "approval": "pending"
}
```

Response 200: `sections` always holds the three types in this order (the page hides an empty one); items inside a
section are sorted by description A → Z; `summary` counts the whole set, ignoring the filters. `updatedAt` is when the
newest version was saved. `inForceIsDraft: true` shows as "1 (taslak)" in "Kullanılan sürüm".

```json
{
  "summary": {
    "total": 8,
    "pending": 2
  },
  "sections": [
    {
      "type": "red_flag",
      "count": 0,
      "items": []
    },
    {
      "type": "threshold",
      "count": 1,
      "items": [
        {
          "ruleKey": "threshold.default",
          "description": "Planı durduran ağrı ve zorluk eşiği",
          "approved": false,
          "version": 2,
          "inForceVersion": 1,
          "inForceIsDraft": false,
          "updatedAt": "2027-04-06T07:15:00.000Z"
        }
      ]
    },
    {
      "type": "intensity_limit",
      "count": 1,
      "items": [
        {
          "ruleKey": "intensity_limit.osteoporosis_max_sets",
          "description": "Kemik erimesi olanlarda set sayısı en çok 2",
          "approved": false,
          "version": 1,
          "inForceVersion": 1,
          "inForceIsDraft": true,
          "updatedAt": "2027-03-29T10:30:00.000Z"
        }
      ]
    }
  ],
  "lists": {
    "chronicConditions": {
      "approved": false,
      "items": [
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
    },
    "redFlags": {
      "approved": false,
      "items": [
        {
          "key": "night_pain",
          "label": "Geceleri geçmeyen ağrı"
        },
        {
          "key": "groin_numbness",
          "label": "Kasık bölgesinde uyuşma"
        }
      ]
    }
  }
}
```

Errors: common only.

### GET /api/panel/rules/:ruleKey

Who: expert, admin. XP-8 detail and the data XP-6 edits. Path `ruleKey` (text ≤ 100, e.g. `threshold.default`). Query
`version` (optional whole number ≥ 1) reads that version instead of the newest (the "sürümü yeni sekmede aç" link).

Response 200: the answer is a union discriminated by `type`; `values` and `inForce.values` have the shape of that type: `{ painThreshold, difficultyThreshold }` (threshold) ·
`{ symptom: { key, label } }` (red flag) · `{ appliesTo: { kind, key, label }, limits: { maxSets, maxReps,
maxDurationSeconds } }` (intensity limit; a limit that is not set is `null`, shown as "Sınır yok"). `appliesTo.label`
is the specialist label for a chronic condition and **`null` for `region` and `activity_level`** (the web names regions and
activity levels itself). `inForce` is the
version the plans use now; the page shows the "Onay bekleyen değişiklik" card by comparing `values` with
`inForce.values` when `inForce.version !== version`. A rule never approved has `inForce.isDraft: true` and
`inForce.version === version` (XP-8d).

Pending threshold (XP-8a):

```json
{
  "ruleKey": "threshold.default",
  "type": "threshold",
  "description": "Planı durduran ağrı ve zorluk eşiği",
  "version": 2,
  "approved": false,
  "approvedBy": null,
  "approvedAt": null,
  "savedBy": {
    "displayName": "Fzt. Deniz Uçar"
  },
  "savedAt": "2027-04-06T07:15:00.000Z",
  "values": {
    "painThreshold": 7,
    "difficultyThreshold": 8
  },
  "inForce": {
    "version": 1,
    "isDraft": false,
    "description": "Planı durduran ağrı ve zorluk eşiği",
    "approvedBy": {
      "displayName": "Dr. Fzt. Elif Kara"
    },
    "approvedAt": "2027-03-01T09:00:00.000Z",
    "values": {
      "painThreshold": 7,
      "difficultyThreshold": 9
    }
  }
}
```

Approved red flag (XP-8c):

```json
{
  "ruleKey": "red_flag.night_pain",
  "type": "red_flag",
  "description": "Geceleri geçmeyen ağrı",
  "version": 1,
  "approved": true,
  "approvedBy": {
    "displayName": "Dr. Fzt. Elif Kara"
  },
  "approvedAt": "2027-03-01T09:00:00.000Z",
  "savedBy": {
    "displayName": "Dr. Fzt. Elif Kara"
  },
  "savedAt": "2027-03-01T08:50:00.000Z",
  "values": {
    "symptom": {
      "key": "night_pain",
      "label": "Geceleri geçmeyen ağrı"
    }
  },
  "inForce": {
    "version": 1,
    "isDraft": false,
    "description": "Geceleri geçmeyen ağrı",
    "approvedBy": {
      "displayName": "Dr. Fzt. Elif Kara"
    },
    "approvedAt": "2027-03-01T09:00:00.000Z",
    "values": {
      "symptom": {
        "key": "night_pain",
        "label": "Geceleri geçmeyen ağrı"
      }
    }
  }
}
```

Draft intensity limit (XP-8d):

```json
{
  "ruleKey": "intensity_limit.osteoporosis_max_sets",
  "type": "intensity_limit",
  "description": "Kemik erimesi olanlarda set sayısı en çok 2",
  "version": 1,
  "approved": false,
  "approvedBy": null,
  "approvedAt": null,
  "savedBy": {
    "displayName": "Kerem Aydın"
  },
  "savedAt": "2027-03-29T10:30:00.000Z",
  "values": {
    "appliesTo": {
      "kind": "chronic_condition",
      "key": "osteoporosis",
      "label": "Kemik erimesi (osteoporoz)"
    },
    "limits": {
      "maxSets": 2,
      "maxReps": null,
      "maxDurationSeconds": null
    }
  },
  "inForce": {
    "version": 1,
    "isDraft": true,
    "description": "Kemik erimesi olanlarda set sayısı en çok 2",
    "approvedBy": null,
    "approvedAt": null,
    "values": {
      "appliesTo": {
        "kind": "chronic_condition",
        "key": "osteoporosis",
        "label": "Kemik erimesi (osteoporoz)"
      },
      "limits": {
        "maxSets": 2,
        "maxReps": null,
        "maxDurationSeconds": null
      }
    }
  }
}
```

Errors: `ERR_NOT_FOUND` 404 (no such rule or version).

### POST /api/panel/rules

Who: expert, admin. XP-6b/c: a new rule. Only an `intensity_limit` can be created (K-18): `type` must be
`intensity_limit` (anything else is `type: invalid`). The server makes the `ruleKey` and saves version 1 awaiting
approval; being the only version it is used by plans at once as a draft (K-18).

Request (body; limits from KAPSAM § 6):

| Field | Type / limit |
|-------|--------------|
| `type` | `intensity_limit` |
| `description` | text, trimmed, 1–500 |
| `appliesTo.kind` | `chronic_condition` · `region` · `activity_level` |
| `appliesTo.key` | a chronic-condition key of the specialist list, or a region (`lower_back`, `neck`, `shoulder`, `knee`), or an activity level (`low`, `medium`, `high`), matching `kind`; otherwise `appliesTo.key: invalid` |
| `limits.maxSets`, `limits.maxReps`, `limits.maxDurationSeconds` | each a whole number ≥ 1 (sets ≤ 999, reps ≤ 999, seconds ≤ 3600); **at least one** is required, else `limits: invalid`; leave a limit out to leave it unset |

```json
{
  "type": "intensity_limit",
  "description": "Diz ağrısında süreli egzersizler en çok 30 sn",
  "appliesTo": {
    "kind": "region",
    "key": "knee"
  },
  "limits": {
    "maxDurationSeconds": 30
  }
}
```

Response 201: the created rule, same shape as `GET /:ruleKey`.

Errors: common only (`fields` keys e.g. `description`, `appliesTo.key`, `limits`).

Rules: K-18, K-16, KAPSAM § 6.

### PUT /api/panel/rules/:ruleKey

Who: expert, admin. XP-6a: saves the edit as the next version, awaiting approval (K-16, K-18). The old version stays.

Request: path `ruleKey`; body by type, plus `baseVersion` (whole number ≥ 1), the version the form was opened on
(compared with the newest version, never written). `type` must equal the stored type, else `type: invalid`.

| Type | Fields |
|------|--------|
| `threshold` | `description` (1–500), `painThreshold`, `difficultyThreshold` (whole numbers 0–10), `baseVersion` |
| `red_flag` | `description` (1–500), `symptom` (key; must equal the stored symptom, else `symptom: invalid`), `baseVersion` |
| `intensity_limit` | `description` (1–500), `appliesTo`, `limits` as in POST, `baseVersion` |

```json
{
  "type": "threshold",
  "description": "Planı durduran ağrı ve zorluk eşiği",
  "painThreshold": 7,
  "difficultyThreshold": 8,
  "baseVersion": 1
}
```

Response 200: the saved rule (the new version, same shape as `GET /:ruleKey`).

Version conflict: when `baseVersion` is not the newest version nothing is saved and the answer is 409, same as for
exercises (XP-4f, "Bu kural siz düzenlerken değişti."). "Yine de kaydet" sends the same body again with `baseVersion`
set to `conflict.currentVersion`; it saves as the next version.

```json
{
  "code": "ERR_VERSION_CONFLICT",
  "conflict": {
    "currentVersion": 2,
    "savedBy": {
      "displayName": "Fzt. Deniz Uçar"
    },
    "savedAt": "2027-04-06T07:15:00.000Z"
  }
}
```

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_VERSION_CONFLICT` | 409 | `baseVersion` differs from the newest version (answer carries `conflict`) |
| `ERR_NOT_FOUND` | 404 | no such rule |

### POST /api/panel/rules/:ruleKey/approve

Who: **expert only** (an admin gets `ERR_FORBIDDEN`). XP-8 "Onayla", no dialog.

Request: body `{ "baseVersion": <number> }`, the version the expert read. Approves the newest version and stores
approver and time; that version is then the one in force.

```json
{
  "baseVersion": 2
}
```

Response 200: the rule, same shape as `GET /:ruleKey` (`approved: true`, `inForce.version` = this version).

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_VERSION_CONFLICT` | 409 | a newer version was saved after the page opened; nothing is approved |
| `ERR_INVALID_STATE` | 409 | the newest version is already approved |
| `ERR_NOT_FOUND` | 404 | no such rule |

There is no delete and no "remove approval" endpoint (K-18). The chronic-condition and red-flag lists have no write
endpoint: they change as data with the specialist (İP-19).

## New error codes in this area

None. `ERR_VERSION_CONFLICT` (409, named in KAPSAM K-16) and the `AppError` extension that carries its `conflict` field
belong to **İP-15a** (`server/src/errors/codes/panel-exercises.ts`, see `panel-exercises.md`); İP-16a only uses them
(it also sends the same `conflict` shape: `currentVersion`, `savedBy`, `savedAt`).

## Open points

- DECISION: the rule URL uses the stable `ruleKey`, not a row id (every version is a row).
- DECISION: a red-flag rule's `symptom` cannot change on edit (one rule per list item, K-18); the page shows it
  read-only and still sends it.
- DECISION: `approve` carries `baseVersion` and refuses a newer, unseen version.
- DECISION: upper caps on intensity limits (sets ≤ 999, reps ≤ 999, seconds ≤ 3600); KAPSAM § 6 has none.
- The `ClinicalRule` table has no approval fields yet: İP-16a adds `approved`, approved by, approved at and the
  creator (`savedBy`), and changes `readClinicalRules` to "newest approved, else newest draft" (PLAN, İP-14 notes).
- Intensity-limit `appliesTo` maps to the stored condition (`condition.condition` / `condition.region` /
  `condition.activityLevel`), `limits` to `constraint.setsMax` / `repsMax` / `durationMax` (rule-data.ts); the API
  never shows the JSON.
- `lists.*.approved` is true when every item of that list is approved; İP-19 owns the list data.
