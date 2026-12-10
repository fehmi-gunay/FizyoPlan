# API: SUS (usability survey)

Server: İP-36a · Page: İP-36b · Design: ekranlar.md § 31 SU-1 (and the offer card on TD-1, § 4 TD-1n)
Prefix: `/api/sus` · Schemas and exact JSON examples: `server/src/sus/contract.ts` (`examples`)

Common: session cookie required (`ERR_UNAUTHENTICATED` 401); role `user` only (`ERR_FORBIDDEN` 403 otherwise: experts and
admins do not take the survey); own answer only (K-2). **No answer of this area ever carries the score** (Denklem 5 is
computed on the server for the admin statistics; the user never sees it, K-21). The ten item texts (SUS-TR) are web strings;
the API knows only item numbers 1-10.

When the offer is made (K-21): the user has a plan that has been approved for at least 7 days (today ≥ start date + 7) or
whose plan has ended (`completed`, or `terminated` after approval), and has not answered. A plan that never ran does not count.

### GET /api/sus/status

- **Who:** user, own status.
- **Request:** none.
- **Response:** `200`

```json
{ "status": "offered", "snoozedUntil": null, "answeredAt": null }
```

`status`:

| Value | Meaning | Today card | Profile card |
|-------|---------|-----------|--------------|
| `not_offered` | not eligible yet | no | none |
| `offered` | eligible, not answered, not postponed today | yes | "Ankete başla" |
| `snoozed` | "Sonra" pressed; `snoozedUntil` = the first day (Europe/Istanbul) the card shows again | no | "Ankete başla" |
| `answered` | answered once; `answeredAt` set | no | "… cevapladınız. Teşekkür ederiz." |

`snoozedUntil` is set only for `snoozed`, `answeredAt` only for `answered`; both are `null` otherwise. `GET /api/today`
carries `susOffer: true` exactly when `status` is `offered`. SU-1 may be opened while `offered` or `snoozed`; the page shows
"Bu anket henüz açılmadı." for `not_offered` and "Bu anketi … cevapladınız." for `answered`.

```json
{ "status": "snoozed", "snoozedUntil": "2027-04-08", "answeredAt": null }
```

- **Errors:** ERR_UNAUTHENTICATED 401, ERR_FORBIDDEN 403, ERR_DB_CONNECTION 503.
- **Rules:** K-21 offer, postponement, once only.

### POST /api/sus/answers

Sends the ten answers (SU-1 "Gönder").

- **Who:** user, own answer; allowed only while `status` is `offered` or `snoozed`.
- **Request:** body

| Field | Type | Limits |
|-------|------|--------|
| `answers` | array of whole numbers | exactly 10 items, item 1 first, each 1-5 |

```json
{ "answers": [4, 2, 4, 1, 4, 2, 5, 2, 4, 2] }
```

`userId` and any score sent are dropped (K-2). The page checks that every item is answered before sending; the server
reports an incomplete or out-of-range list as `ERR_INVALID_INPUT` with `fields.answers` (`too_small` / `too_big`) or
`fields.answers.<index>` (`too_small`, `too_big`, `invalid`; index 0 = item 1).

- **Response:** `201`, the answer holds no score:

```json
{ "answeredAt": "2027-04-07T07:30:00.000Z" }
```

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | The role is not `user` |
| ERR_INVALID_INPUT | 400 | Not exactly ten whole numbers 1-5 |
| ERR_INVALID_STATE | 409 | Already answered (answered once only), or not offered yet |
| ERR_DB_CONNECTION | 503 | Nothing was saved |

- **Rules:** K-21 answered once; answers 1-5; score computed and stored on the server only. K-26 not relevant (no health data), but the answers are never logged.

### POST /api/sus/snooze

"Sonra": hides the Today card until the next day (Europe/Istanbul). Allowed from the card and from SU-1.

- **Who:** user.
- **Request:** no fields.
- **Response:** `200`

```json
{ "status": "snoozed", "snoozedUntil": "2027-04-08" }
```

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_UNAUTHENTICATED | 401 | No valid session |
| ERR_FORBIDDEN | 403 | The role is not `user` |
| ERR_INVALID_STATE | 409 | Not offered (`not_offered`) or already answered |
| ERR_DB_CONNECTION | 503 | Nothing was saved |

- **Rules:** K-21 "Sonra" hides the card until the next day; the survey stays open from Profile; pressing it again on a `snoozed` status is allowed and answers the same `snoozedUntil`.

## Open points

- DECISION: "7 active days" = approved at least 7 days ago (today ≥ start date + 7, i.e. from the 8th day, matching "Planınızın 7. gününden sonra"); the plan may be `active`, `suspended` or `under_review` meanwhile. "Has ended" includes a plan terminated after it started. KAPSAM § 4.7 K-21 [default] is silent on both.
- DECISION: a postponed ("Sonra") survey can still be opened and answered from Profile (K-21: "until answered, the survey also opens from Profile").
- DECISION: experts and admins get `ERR_FORBIDDEN`; the SUS is a user survey (K-21, SU-1 is a user screen).
- No `ERR_` code is new in this area.
