# API: admin (`/api/admin`) and the first-sign-in password (AU-5)

Server: İP-34a · Page: İP-34b (AD-1…AD-4 and AU-5) · Design:
`design/ekranlar.md` § 27 (AU-5), § 34 (AD-1), § 35 (AD-2), § 36 (AD-3), § 37 (AD-4) · Contract:
`server/src/admin/contract.ts` (zod schemas and the exact examples below)

Conventions: as in `panel-exercises.md` (JSON; error shape `{ "code", "fields"? }`; ISO-8601 UTC times; calendar days
`YYYY-MM-DD` in Europe/Istanbul; keys, never UI text; unknown body keys are dropped, K-2: `role`, `status`, `userId`,
`active` are never read). **Every endpoint under `/api/admin` needs the role `admin`** (K-2, KAPSAM § 9.4). This is
the only panel area that shows names and emails, and only of accounts (never health data, KAPSAM § 8). Passwords and
temporary passwords are never part of any answer.

Common errors (every endpoint under `/api/admin`):

| Code | HTTP | When |
|------|------|------|
| `ERR_UNAUTHENTICATED` | 401 | no valid session |
| `ERR_PASSWORD_CHANGE_REQUIRED` | 403 | signed in with a temporary password that was not replaced yet (K-24), see AU-5 below |
| `ERR_FORBIDDEN` | 403 | the role is not `admin` (an expert gets GE-2b "Panele dön") |
| `ERR_INVALID_INPUT` | 400 | a query, path or body field breaks its limit (with `fields`) |

### GET /api/admin/overview

Who: admin. AD-1 counts, read when the page opens (no refresh).

Response 200: `accounts.users` counts the role `user` only (experts and admins are counted apart); `plans.active`
counts status `active`; `plansToday.count` counts plans created today (Europe/Istanbul, K-10) and `lastCreatedAt`
is the newest of them (`null` when none); `exercises` count the current version's approval state (approved /
awaiting).

```json
{
  "today": "2027-04-07",
  "accounts": {
    "users": 44,
    "experts": 3,
    "admins": 1
  },
  "plans": {
    "active": 18,
    "suspended": 1,
    "pendingApproval": 2
  },
  "plansToday": {
    "count": 1,
    "lastCreatedAt": "2027-04-07T06:12:00.000Z"
  },
  "exercises": {
    "approved": 125,
    "pending": 3
  }
}
```

Errors: common only.

### GET /api/admin/users

Who: admin. AD-2 account list: users, experts and admins, no health data.

Request (query):

| Field | Type / limit | Default |
|-------|--------------|---------|
| `q` | text ≤ 254; matches first name, last name and email | none |
| `role` | `all` · `user` · `expert` · `admin` | `all` |
| `account` | `all` · `open` (active) · `closed` (deactivated) | `all` |
| `sort` / `order` | `name` (last name, first name) · `createdAt` · `lastSignInAt` / `asc` · `desc` | `createdAt` / `desc` |
| `page` / `pageSize` | ≥ 1 / 1–50 | 1 / 20 |

```json
{
  "role": "expert",
  "account": "all",
  "sort": "createdAt",
  "order": "desc",
  "page": 1,
  "pageSize": 20
}
```

Response 200 (`summary` counts every account, ignoring the filters). `firstSignInPending` is true while an expert (or
the seeded admin) has not set their own password ("İlk giriş bekleniyor"); `lastSignInAt` is `null` when the account
never signed in. The page links only experts to AD-3 (`/experts/:id`); users and the admin have no detail page.

```json
{
  "items": [
    {
      "id": 52,
      "title": "Fzt.",
      "firstName": "Selin",
      "lastName": "Koç",
      "email": "selin.koc@ornek.com",
      "role": "expert",
      "createdAt": "2027-04-07T06:52:00.000Z",
      "lastSignInAt": null,
      "active": true,
      "firstSignInPending": true
    },
    {
      "id": 31,
      "title": "Fzt.",
      "firstName": "Deniz",
      "lastName": "Uçar",
      "email": "deniz.ucar@ornek.com",
      "role": "expert",
      "createdAt": "2027-03-15T07:05:00.000Z",
      "lastSignInAt": "2027-04-06T15:05:00.000Z",
      "active": true,
      "firstSignInPending": false
    },
    {
      "id": 24,
      "title": "Fzt.",
      "firstName": "Burak",
      "lastName": "Tekin",
      "email": "burak.tekin@ornek.com",
      "role": "expert",
      "createdAt": "2027-03-01T11:00:00.000Z",
      "lastSignInAt": "2027-03-31T13:20:00.000Z",
      "active": false,
      "firstSignInPending": false
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 3,
  "summary": {
    "total": 48,
    "users": 44,
    "experts": 3,
    "admins": 1
  }
}
```

Errors: common only.

Rules: K-24 (experts from the user list), KAPSAM § 8 (name, email, role, sign-up date, last sign-in, active flag; no
health data).

### POST /api/admin/experts

Who: admin. AD-3a: creates an expert account (role `expert`, set by the server, never from the body). A temporary
password is generated, stored only as a hash and emailed to the new address; the account must set its own password at
first sign-in (`mustChangePassword`). The event `expert_created` is written to the sign-in log with the admin as actor
(K-25).

Request (body; limits from KAPSAM § 6):

| Field | Type / limit |
|-------|--------------|
| `title` | optional text ≤ 30, trimmed; empty = no title |
| `firstName`, `lastName` | text, trimmed, 1–50 |
| `email` | valid email ≤ 254, trimmed, stored lower-case; unique |

```json
{
  "title": "Fzt.",
  "firstName": "Selin",
  "lastName": "Koç",
  "email": "selin.koc@ornek.com"
}
```

Order on the server: the account is created in a transaction; the email is sent **after the commit**. If sending fails the
account stays (`mustChangePassword: true`, temporary password stored as a hash) and the answer is
`ERR_EMAIL_NOT_SENT`; the admin finds the account in AD-2 and uses "resend" (below). The sign-in log has
`expert_created` in both cases.

Response 201: the new account (AD-3c). It is the same shape as `GET /experts/:id`:

```json
{
  "id": 52,
  "title": "Fzt.",
  "firstName": "Selin",
  "lastName": "Koç",
  "email": "selin.koc@ornek.com",
  "role": "expert",
  "active": true,
  "firstSignInPending": true,
  "createdAt": "2027-04-07T06:52:00.000Z",
  "createdBy": {
    "displayName": "Kerem Aydın"
  },
  "lastSignInAt": null,
  "deactivatedBy": null,
  "deactivatedAt": null
}
```

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_EMAIL_EXISTS` | 409 | an account with this email exists (also a deactivated one) |
| `ERR_EMAIL_NOT_SENT` | 503 | the account **was created** (committed) but the temporary password email could not be sent; the answer is only `{ "code": "ERR_EMAIL_NOT_SENT" }` and the account is in the list as "İlk giriş bekleniyor" |

Rules: K-24 (admin creates, temporary password emailed, first sign-in sets a new one), K-25 (logged), KAPSAM § 6.

### GET /api/admin/experts/:id

Who: admin. AD-3 detail. Path `id` (number). Only accounts with the role `expert` exist here (a user or admin id is
`ERR_NOT_FOUND`: those have no detail page).

Response 200: an account that was closed (AD-3f):

```json
{
  "id": 24,
  "title": "Fzt.",
  "firstName": "Burak",
  "lastName": "Tekin",
  "email": "burak.tekin@ornek.com",
  "role": "expert",
  "active": false,
  "firstSignInPending": false,
  "createdAt": "2027-03-01T11:00:00.000Z",
  "createdBy": {
    "displayName": "Kerem Aydın"
  },
  "lastSignInAt": "2027-03-31T13:20:00.000Z",
  "deactivatedBy": {
    "displayName": "Kerem Aydın"
  },
  "deactivatedAt": "2027-04-02T07:15:00.000Z"
}
```

Notes: `createdBy`, `deactivatedBy` and `deactivatedAt` come from the account-change log (K-25); `deactivatedBy` and
`deactivatedAt` are `null` while the account is open or after it was reopened. The page's "Şifre" row reads
`firstSignInPending` ("Geçici şifre; ilk girişte değişecek" / "Uzmanın kendi şifresi"). The name and the email cannot
be edited (K-24): there is no update endpoint.

Errors: `ERR_NOT_FOUND` 404.

### POST /api/admin/experts/:id/resend-password

Who: admin. The "resend" path after `ERR_EMAIL_NOT_SENT`, and for a temporary password that never arrived. No body.
Only for an expert who has not signed in yet (`firstSignInPending: true`) and is active: the server makes a **new**
temporary password (the old one stops working), stores its hash and emails it. Never returned in the answer.

Response 200: the account, same shape as `GET /experts/:id`.

Errors: `ERR_INVALID_STATE` 409 (the expert already set their own password, or the account is deactivated) ·
`ERR_EMAIL_NOT_SENT` 503 (still cannot be sent; the old temporary password then stays valid) · `ERR_NOT_FOUND` 404.

### POST /api/admin/experts/:id/deactivate

Who: admin. AD-3e "Hesabı kapat". No body. Sets the account to deactivated and **ends all its sessions at once**
(session version + 1, K-24); the expert cannot sign in (`ERR_ACCOUNT_DEACTIVATED`). Approvals and decisions keep
their name. Writes `expert_deactivated` to the sign-in log with the admin as actor.

Response 200: the account, same shape as `GET /experts/:id` (`active: false`).

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_INVALID_STATE` | 409 | the account is already deactivated |
| `ERR_NOT_FOUND` | 404 | no such expert |

### POST /api/admin/experts/:id/reactivate

Who: admin. AD-3 "Hesabı yeniden aç". No body, no dialog. Writes `expert_reactivated`; `expert_password_resent` (the admin sent a new temporary password, with the admin as `actor`).

Response 200: the account (`active: true`).

Errors: `ERR_INVALID_STATE` 409 (the account is already open) · `ERR_NOT_FOUND` 404.

An expert is never deleted: there is no delete endpoint (K-24).

### GET /api/admin/login-logs

Who: admin. AD-4 sign-in log (K-25): sign-ins, sign-outs, password events and expert-account changes with time,
account, result and IP address; no health data. Entries are kept 1 year and read newest first.

Request (query):

| Field | Type / limit | Default |
|-------|--------------|---------|
| `q` | text ≤ 254; matches the name or email of a **known** account (the typed email of a failed sign-in is not stored) | none |
| `from`, `to` | calendar days `YYYY-MM-DD` (Europe/Istanbul), both included; `to` before `from` is `fields.to: invalid` (AD-4e) | the last 7 days up to today |
| `event` | `all` · `sign_in` · `sign_out` · `password_reset_requested` · `password_reset` · `password_set` · `expert_created` · `expert_deactivated` · `expert_reactivated` · `expert_password_resent` | `all` |
| `result` | `all` · `success` · `failure` | `all` |
| `order` | `asc` · `desc` (by time) | `desc` |
| `page` / `pageSize` | ≥ 1 / 1–50 | 1 / 20 |

```json
{
  "from": "2027-04-01",
  "to": "2027-04-07",
  "event": "all",
  "result": "all",
  "order": "desc",
  "page": 1,
  "pageSize": 20
}
```

Response 200: `subject` is `user` (a known account; `user` is set), `unknown_email` (failed sign-in, no account; `user`
is `null` → "Bilinmeyen hesap") or `deleted_user` (K-22; `user` is `null` → "Silinmiş kullanıcı"). `user.displayName`
holds the title for experts ("Fzt. Selin Koç"). `failureReason` is set only when `result` is `failure`:
`wrong_password` · `unknown_account` · `account_closed` · `rate_limited` · `wrong_code` · `code_expired`. `actor` is the
admin who did an `expert_*` event. `summary.from` / `summary.to` is the range used; `failureCount` is the number of
failed rows in that range with the same `q` and `event`, whatever `result` is asked (chip "Başarısız · 23").

Event meaning: `sign_in`, `sign_out`; `password_reset_requested` (code asked, K-23); `password_reset` (code accepted,
new password set); `password_set` (the first-sign-in password of AU-5); `expert_created`; `expert_deactivated`;
`expert_reactivated`.

```json
{
  "items": [
    {
      "id": 9412,
      "at": "2027-04-07T06:52:00.000Z",
      "subject": "user",
      "user": {
        "displayName": "Fzt. Selin Koç",
        "role": "expert"
      },
      "event": "expert_created",
      "result": "success",
      "failureReason": null,
      "actor": {
        "displayName": "Kerem Aydın"
      },
      "ip": "85.105.12.40"
    },
    {
      "id": 9411,
      "at": "2027-04-07T06:28:00.000Z",
      "subject": "user",
      "user": {
        "displayName": "Ayşe Yılmaz",
        "role": "user"
      },
      "event": "sign_in",
      "result": "success",
      "failureReason": null,
      "actor": null,
      "ip": "78.180.44.21"
    },
    {
      "id": 9408,
      "at": "2027-04-07T06:14:00.000Z",
      "subject": "unknown_email",
      "user": null,
      "event": "sign_in",
      "result": "failure",
      "failureReason": "unknown_account",
      "actor": null,
      "ip": "176.88.3.9"
    },
    {
      "id": 9402,
      "at": "2027-04-07T05:15:00.000Z",
      "subject": "user",
      "user": {
        "displayName": "Hasan Öztürk",
        "role": "user"
      },
      "event": "sign_in",
      "result": "failure",
      "failureReason": "wrong_password",
      "actor": null,
      "ip": "31.142.90.18"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 4,
  "summary": {
    "from": "2027-04-01",
    "to": "2027-04-07",
    "failureCount": 2
  }
}
```

Errors: common only (`fields.to` for the date range).

Rules: K-25 (what is logged, 1 year, admins only), K-22 ("silinmiş kullanıcı"), K-27 (`rate_limited`).

## AU-5 — set the new password: `POST /api/auth/password`

Who: a signed-in **expert or admin whose `mustChangePassword` is true** (an expert created in AD-3, or the seeded
admin, K-24). Not under `/api/admin`: that router is for admins only and an expert would get `ERR_FORBIDDEN`. The
route belongs to the auth area (`/api/auth`) and is built by İP-34a.

DECISION: the path is `POST /api/auth/password`, not an admin path, because an expert must reach it; chose it over a
second router with its own role check because the prefix is already taken by İP-07a's auth router; KAPSAM silent.

Request (body): `newPassword` — text, at least 8 characters with at least one letter and one digit, at most 72 bytes
(K-1, K-24). The current (temporary) password is not asked: the session proves it. The "Yeni şifre (tekrar)" box is
checked in the page only. Never log the value.

Effect: the new password is stored as a bcrypt hash, `mustChangePassword` becomes false, the session version is raised
(older sessions end) and a new session cookie is set for this caller; `password_set` is written to the sign-in log.

Response 200:

```json
{
  "mustChangePassword": false
}
```

Errors:

| Code | HTTP | When |
|------|------|------|
| `ERR_INVALID_INPUT` | 400 | `newPassword` missing or breaking the rule (`fields.newPassword`: `required` / `too_small` / `too_big` / `invalid`) |
| `ERR_PASSWORD_SAME_AS_TEMPORARY` | 400 | the new password equals the temporary one (K-24; "Yeni şifre geçici şifreden farklı olmalı.") |
| `ERR_INVALID_STATE` | 409 | `mustChangePassword` is already false (the page sends the user to their start page) |
| `ERR_UNAUTHENTICATED` | 401 | no valid session |

```json
{
  "code": "ERR_PASSWORD_SAME_AS_TEMPORARY"
}
```

**The gate (K-24):** while `mustChangePassword` is true, every route answers 403 `ERR_PASSWORD_CHANGE_REQUIRED`,
except `POST /api/auth/password`, `GET /api/auth/me` and sign-out. The page then shows AU-5 whichever address was
opened:

```json
{
  "code": "ERR_PASSWORD_CHANGE_REQUIRED"
}
```

`GET /api/auth/me` and the sign-in answer return `user.mustChangePassword` (boolean) for this purpose and `user.title`
(text or `null`; an expert's title, İP-34a adds both to the existing user object). A password reset (K-23) also clears the flag.

## New error codes in this area

None of these is named in KAPSAM; İP-34a adds them in `server/src/errors/codes/admin.ts` (the code files are per area,
`codes.ts` only lists them). `ERR_PASSWORD_CHANGE_REQUIRED` is used by every area's routes through the gate, but its
definition lives there:

| Code | HTTP | Used by |
|------|------|---------|
| `ERR_PASSWORD_CHANGE_REQUIRED` | 403 | every route while the temporary password stands (K-24), all areas |
| `ERR_PASSWORD_SAME_AS_TEMPORARY` | 400 | `POST /api/auth/password` |
| `ERR_EMAIL_NOT_SENT` | 503 | `POST /api/admin/experts`, `POST /api/admin/experts/:id/resend-password` |

## Open points

- DECISION: AU-5 is `POST /api/auth/password` (see above).
- DECISION: if the temporary password email cannot be sent, the account is kept (created in a transaction, email sent
  after the commit) and the admin gets `ERR_EMAIL_NOT_SENT`; "resend" is `POST /experts/:id/resend-password`. The design
  has no resend button yet: the page package may offer it on the "İlk giriş bekleniyor" detail (AD-3c) or leave it to the
  expert's "Şifremi unuttum" (K-24); Fehmi decides. Chosen over rolling back because the admin would otherwise retype
  the form and a half-sent email could still arrive. KAPSAM silent.
- DECISION: the first-sign-in password event is `password_set`; the design names it "Yeni şifre belirlendi (ilk giriş)".
- The sign-in log schema needs İP-34a's migration: the events above (today `LoginLog.event` has only `sign_in`,
  `sign_out`, `password_reset`, `expert_account_change`), a failure reason column, and the acting admin of an
  `expert_*` event. `createdBy` / `deactivatedBy` of an expert are read from those rows.
- `User.title` (optional, ≤ 30) is a migration of İP-34a (PLAN, İP-32 notes). `displayName` = title + first name + last
  name, joined with spaces.
- Search in AD-2 (`q`) matches the first name, last name and email as the MySQL column collation compares them: with
  the usual case-insensitive collation "I" and "ı", "İ" and "i" are not guaranteed to match as a Turkish reader expects,
  and accents may or may not fold depending on the collation. The server does no extra folding; İP-34a documents the
  collation it relies on.
- A reopened account keeps `createdBy`; `deactivatedBy` / `deactivatedAt` clear when it is reopened.
- AD-2 sorting `name` means last name, then first name.
- The date range is not capped; entries older than 1 year no longer exist (K-25).
