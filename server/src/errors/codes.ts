// Every `ERR_` code the API can answer with. The API returns codes and field names, never Turkish text; the web
// turns a code into a message (CLAUDE.md "Decisions"). A code named in docs/KAPSAM.md is listed once here;
// the three generic codes at the end and ERR_DB_UNAVAILABLE (health route) are not named by a rule.

export const ERROR_CODES = [
  // KAPSAM § 4.3 K-1 sign-up
  'ERR_AGE_RESTRICTED',
  'ERR_EMAIL_EXISTS',
  // KAPSAM § 4.3 K-2 access and sign-in
  'ERR_UNAUTHENTICATED',
  'ERR_INVALID_CREDENTIALS',
  'ERR_ACCOUNT_DEACTIVATED',
  'ERR_FORBIDDEN',
  // KAPSAM § 4.4 K-3 survey fields (and every other validated input)
  'ERR_INVALID_INPUT',
  // KAPSAM § 4.4 K-4 risk rules cannot be read
  'ERR_RULE_NOT_FOUND',
  // KAPSAM § 4.4 K-5 plan request failures
  'ERR_PLAN_NOT_CREATED',
  'ERR_AI_TIMEOUT',
  'ERR_AI_INVALID_RESPONSE',
  'ERR_AI_UNAVAILABLE',
  // KAPSAM § 4.4 K-8 rules or exercises cannot be read
  'ERR_DB_CONNECTION',
  // KAPSAM § 4.4 K-11 a plan transition that is not allowed
  'ERR_INVALID_STATE',
  // Not named in KAPSAM
  'ERR_DB_UNAVAILABLE', // GET /api/health: the database does not answer
  'ERR_NOT_FOUND', // unknown /api route
  'ERR_RATE_LIMITED', // KAPSAM § 4.3 K-27
  'ERR_INTERNAL', // anything unexpected; never carries a message
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/** The HTTP status each code is answered with unless an AppError says otherwise. */
export const DEFAULT_STATUS: Record<ErrorCode, number> = {
  ERR_AGE_RESTRICTED: 400,
  ERR_EMAIL_EXISTS: 409,
  ERR_UNAUTHENTICATED: 401,
  ERR_INVALID_CREDENTIALS: 401,
  ERR_ACCOUNT_DEACTIVATED: 403,
  ERR_FORBIDDEN: 403,
  ERR_INVALID_INPUT: 400,
  ERR_RULE_NOT_FOUND: 500,
  ERR_PLAN_NOT_CREATED: 422,
  ERR_AI_TIMEOUT: 504,
  ERR_AI_INVALID_RESPONSE: 502,
  ERR_AI_UNAVAILABLE: 503,
  ERR_DB_CONNECTION: 503,
  ERR_INVALID_STATE: 409,
  ERR_DB_UNAVAILABLE: 503,
  ERR_NOT_FOUND: 404,
  ERR_RATE_LIMITED: 429,
  ERR_INTERNAL: 500,
};
