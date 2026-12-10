// The codes of the first packages (sign-up, sign-in, generic) with their default HTTP status. The API returns codes
// and field names, never Turkish text; the web turns a code into a message (CLAUDE.md "Decisions"). A code named in
// docs/KAPSAM.md is listed once; the three generic codes at the end and ERR_DB_UNAVAILABLE (health route) are not.
export const baseCodes = {
  // KAPSAM § 4.3 K-1 sign-up
  ERR_AGE_RESTRICTED: 400,
  ERR_EMAIL_EXISTS: 409,
  // KAPSAM § 4.3 K-2 access and sign-in
  ERR_UNAUTHENTICATED: 401,
  ERR_INVALID_CREDENTIALS: 401,
  ERR_ACCOUNT_DEACTIVATED: 403,
  ERR_FORBIDDEN: 403,
  // KAPSAM § 4.4 K-3 survey fields (and every other validated input)
  ERR_INVALID_INPUT: 400,
  // KAPSAM § 4.4 K-4 risk rules cannot be read
  ERR_RULE_NOT_FOUND: 500,
  // KAPSAM § 4.4 K-5 plan request failures
  ERR_PLAN_NOT_CREATED: 422,
  ERR_AI_TIMEOUT: 504,
  ERR_AI_INVALID_RESPONSE: 502,
  ERR_AI_UNAVAILABLE: 503,
  // KAPSAM § 4.4 K-8 rules or exercises cannot be read
  ERR_DB_CONNECTION: 503,
  // KAPSAM § 4.4 K-11 a plan transition that is not allowed
  ERR_INVALID_STATE: 409,
  // Not named in KAPSAM
  ERR_DB_UNAVAILABLE: 503, // GET /api/health: the database does not answer
  ERR_NOT_FOUND: 404, // unknown /api route
  ERR_RATE_LIMITED: 429, // KAPSAM § 4.3 K-27
  ERR_INTERNAL: 500, // anything unexpected; never carries a message
} as const satisfies Record<`ERR_${string}`, number>;
