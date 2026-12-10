# API: password reset

Server: İP-33a · Page: İP-33b · Design: ekranlar.md § 25 AU-3, § 26 AU-4
Prefix: `/api/password-reset` · Schemas and exact JSON examples: `server/src/password-reset/contract.ts` (`examples`)

Common: no session needed; every role (user, expert, admin) uses it. Both endpoints answer the same whether the account
exists or not (K-23). The email with the code is sent by the server (Turkish text, KAPSAM § 5) and is not part of the API.
The doc shows no real password value: `<new password>` stands for what the user typed.

How the flow works (K-23): `request` emails a 6-digit code (stored only as a hash, valid 15 minutes, single use, at most 5
wrong attempts). A new `request` 60 seconds after the last one sends a new code and makes the older one invalid. `confirm`
checks the code, sets the new password, ends every older session (session version + 1), clears the must-change-password
flag, writes `LoginLog` event `password_reset` (K-25) and signs the user in (session cookie).

### POST /api/password-reset/request

"Kod gönder" (AU-3) and "Kodu yeniden gönder" (AU-4).

- **Who:** signed-out visitor (a signed-in user may call it too).
- **Request:** body

| Field | Type | Limits |
|-------|------|--------|
| `email` | string | required, valid address, at most 254 characters; trimmed and lower-cased by the server |

```json
{ "email": "ayse.yilmaz@ornek.com" }
```

- **Response:** `200`, always the same body for an existing, unknown or deactivated account:

```json
{ "resendAfterSeconds": 60 }
```

`resendAfterSeconds` is the wait before the next request is useful (the page's counter "0:42 sonra yeniden isteyebilirsiniz").
A request earlier than 60 seconds after the last code is answered the same way but sends no new code. If the mail cannot be
sent the answer is still `200` (the failure is logged without the address).

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_INVALID_INPUT | 400 | `fields.email`: `required` (missing), `invalid` (empty or not an address), `too_big` (over 254) |
| ERR_RATE_LIMITED | 429 | Too many requests from this IP address (K-27); page: "Çok fazla deneme yaptınız." |

- **Rules:** K-23 same answer for an unknown email; new code after 60 s, older code invalid; K-27 rate limit; K-25 logged.

### POST /api/password-reset/confirm

"Şifreyi değiştir" (AU-4).

- **Who:** signed-out visitor.
- **Request:** body

| Field | Type | Limits |
|-------|------|--------|
| `email` | string | as above |
| `code` | string | exactly 6 digits (`^\d{6}$`); a number type is rejected |
| `password` | string | the new password: at least 8 characters, a letter, a digit, at most 72 bytes (K-1; Turkish letters count) |

```json
{ "email": "ayse.yilmaz@ornek.com", "code": "482951", "password": "<new password>" }
```

The "repeat password" field of the form is checked in the page only and is not sent. Any other key is dropped (K-2).
The form checks (`ERR_INVALID_INPUT`) run first and do not use up an attempt; only a code check counts as an attempt.

- **Response:** `200`, the session cookie is set (the user is signed in); the page routes by `role`
  (user → Bugün, expert → XP-1, admin → AD-1; an expert resetting a temporary password does **not** get AU-5):

```json
{
  "user": { "id": 42, "firstName": "Ayşe", "lastName": "Yılmaz", "email": "ayse.yilmaz@ornek.com", "role": "user" }
}
```

- **Errors:**

| Code | HTTP | When |
|------|------|------|
| ERR_INVALID_INPUT | 400 | `fields.email`, `fields.code` (`required` when missing, `invalid` when empty or not 6 digits), `fields.password` (`required` when missing, `too_small` under 8 characters, `invalid` when a letter or a digit is missing, `too_big` over 72 bytes) |
| ERR_RESET_CODE_WRONG | 400 | The code is wrong and attempts remain (AU-4b "Kod yanlış."); counts as an attempt. **New code.** |
| ERR_RESET_CODE_INVALID | 400 | There is no usable code: it expired, was already used, was replaced by a newer one, the 5th wrong attempt was reached, or none was ever requested (AU-4c "Bu kod artık geçerli değil."). Identical for existing, unknown and deactivated emails. **New code.** |
| ERR_RATE_LIMITED | 429 | Too many requests from this IP address (K-27) |

- **Rules:** K-23 (6-digit code, 15 minutes, single use, 5 attempts, older sessions invalid, signed in after reset); K-1 password rule; K-24 a reset also clears the must-change-password flag; K-27.

## Open points

- DECISION: two new codes: `ERR_RESET_CODE_WRONG` (400) and `ERR_RESET_CODE_INVALID` (400). KAPSAM K-23 names no code; the design needs the two different messages (AU-4b vs AU-4c). The lead lists them in "Sona kalanlar"; `codes.ts` gets them in İP-33a.
- DECISION: unknown and deactivated emails are treated exactly like real accounts, so `confirm` never reveals whether an account exists (K-23). A `request` for such an email also creates a dummy code record (valid 15 minutes, 5 attempts, replaced by a newer `request`, same 60-second rule) and sends no mail. `confirm` then answers from the record alone: a record with attempts left and a wrong code → `ERR_RESET_CODE_WRONG`; no record, an expired, used, replaced or exhausted one → `ERR_RESET_CODE_INVALID`. This is the same for every email, registered or not, with or without a prior `request`.
- Note for İP-33a: compare the code in constant time (e.g. `crypto.timingSafeEqual` on the hashes), and do the same amount of work (hashing, record lookup) for real and dummy records, so timing does not reveal the account either. The dummy records live in the same store (or an in-memory map) and must never reach the `PasswordResetCode` user foreign key.
- DECISION: a deactivated account gets no email and the same `200` answer (K-2: it cannot sign in; K-23 same answer).
- DECISION: `request` before the 60 seconds have passed is answered `200` with no new code, not `ERR_RATE_LIMITED`, so the answer does not reveal that the account exists; the page's counter prevents it anyway.
- DECISION: the rate limit (K-27) applies to both endpoints; the numbers are İP-33a's `[default]` (no figure in KAPSAM for reset).
