# API: statistics (`/api/admin/statistics`)

Server: İP-36a · Page: İP-36c (AD-5) · Design: `design/ekranlar.md` § 38 · Contract:
`server/src/statistics/contract.ts` (zod schemas and the exact examples below)

Conventions: as in `panel-exercises.md` (JSON; error shape `{ "code", "fields"? }`; ISO-8601 UTC times). **Admin
only** (K-2, KAPSAM § 9.4): an expert gets `ERR_FORBIDDEN`. The answer holds totals only: never a person's SUS score
or answers, never a name, email or birth date (K-19, K-21).

Common errors: `ERR_UNAUTHENTICATED` 401 · `ERR_PASSWORD_CHANGE_REQUIRED` 403 (temporary password not yet replaced,
K-24) · `ERR_FORBIDDEN` 403 (not an admin).

### GET /api/admin/statistics

Who: admin. AD-5. No query; calculated at the time of the request (no export, no caching promise). Numbers are
whole numbers or plain decimals; **the page formats them** (decimal comma, "p < 0,001" below 0.001, t with two
decimals, mean and s with one, p with three). Only `percent` of U and D is rounded by the server, to one decimal.

Response 200 (AD-5a):

```json
{
  "generatedAt": "2027-04-07T06:50:00.000Z",
  "success": {
    "u": {
      "reviewedPlans": 31,
      "suitablePlans": 28,
      "percent": 90.3
    },
    "d": {
      "plannedItems": 1486,
      "doneItems": 1204,
      "percent": 81
    }
  },
  "sus": {
    "n": 9,
    "target": 15,
    "benchmark": 68,
    "stats": {
      "mean": 77.8,
      "sd": 7.35,
      "t": 4,
      "df": 8,
      "p": 0.0039,
      "result": "higher"
    },
    "distribution": [
      {
        "min": 0,
        "max": 49.9,
        "count": 0
      },
      {
        "min": 50,
        "max": 59.9,
        "count": 0
      },
      {
        "min": 60,
        "max": 69.9,
        "count": 1
      },
      {
        "min": 70,
        "max": 79.9,
        "count": 4
      },
      {
        "min": 80,
        "max": 89.9,
        "count": 3
      },
      {
        "min": 90,
        "max": 100,
        "count": 1
      }
    ]
  },
  "plans": {
    "total": 37,
    "byStatus": {
      "pending_approval": 2,
      "active": 18,
      "suspended": 1,
      "under_review": 0,
      "completed": 9,
      "terminated": 7
    }
  }
}
```

Fields:

| Field | Meaning |
|-------|---------|
| `success.u` | U (Denklem 3): `suitablePlans / reviewedPlans`; every reviewed plan counts once, by its **latest** expert decision (K-20). `percent` is `null` when no plan is reviewed |
| `success.d` | D (Denklem 4): `doneItems / plannedItems` over plans that reached `active`, locked items left out. Planned = items whose day has come (Europe/Istanbul): all items of an ended plan, items up to today in a running plan (K-20). `percent` is `null` when `plannedItems` is 0 |
| `sus.n`, `sus.target` | answers so far; the target is 15 (the page shows the "n < 15" note) |
| `sus.stats` | `null` while `n < 2` (K-21). Else `mean` (x̄), `sd` (s, sample, n − 1), `t = (mean − 68) / (sd / √n)`, `df = n − 1`, `p` two-sided (H₁: μ ≠ 68), `result` at α = 0.05: `higher` (p < 0.05, mean above 68) · `lower` (p < 0.05, mean below 68) · `no_difference` (p ≥ 0.05). When `sd` is 0, `t`, `p` and `result` are `null` |
| `sus.distribution` | `null` while `n < 2`; else the six 10-point ranges in ascending order (the page lists them high to low): 0–49.9, 50–59.9, 60–69.9, 70–79.9, 80–89.9, 90–100; counts add up to `n` |
| `plans.byStatus` | every status is present, also with 0; `plans.total` is their sum |

First set-up, nothing yet (AD-5d); with exactly one SUS answer (AD-5c) the answer is the same with `sus.n: 1`:

```json
{
  "generatedAt": "2027-03-01T08:00:00.000Z",
  "success": {
    "u": {
      "reviewedPlans": 0,
      "suitablePlans": 0,
      "percent": null
    },
    "d": {
      "plannedItems": 0,
      "doneItems": 0,
      "percent": null
    }
  },
  "sus": {
    "n": 0,
    "target": 15,
    "benchmark": 68,
    "stats": null,
    "distribution": null
  },
  "plans": {
    "total": 0,
    "byStatus": {
      "pending_approval": 0,
      "active": 0,
      "suspended": 0,
      "under_review": 0,
      "completed": 0,
      "terminated": 0
    }
  }
}
```

Errors: common only.

Rules: K-20 (U and D definitions), K-21 (SUS, t-test two-sided, n ≥ 2, target n ≥ 15), K-19 (totals only).

## New error codes in this area

None (`ERR_PASSWORD_CHANGE_REQUIRED` is defined in `admin.md`).

## Open points

- DECISION: `distribution` is `null` for n < 2 as well (AD-5c shows no chart); KAPSAM only says the statistics are
  shown from n ≥ 2.
- DECISION: when the standard deviation is 0 the t-test is undefined: `t`, `p` and `result` are `null` and the page
  shows only n, mean and s (KAPSAM silent).
- DECISION: bin edges are inclusive-lower, exclusive-upper (a score of 80 counts in "80–89,9"; 100 in "90–100"); the
  `max` values 49.9 … 89.9 are labels, scores are multiples of 2.5.
- Plans in `pending_approval` count in `plans.byStatus` ("Bugüne kadar oluşturulan plan").
