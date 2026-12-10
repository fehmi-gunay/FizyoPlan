import { describe, expect, it } from 'vitest';
import { DEFAULT_STATUS, ERROR_CODES } from '../../src/errors/codes.js';

// Every code the API answered with before the codes were split into one list per area; none may change or vanish.
const KNOWN: Record<string, number> = {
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

describe('error code composition', () => {
  it('keeps every existing code with its status', () => {
    for (const [code, status] of Object.entries(KNOWN)) {
      expect((DEFAULT_STATUS as Record<string, number>)[code], code).toBe(status);
    }
  });

  it('lists the codes of DEFAULT_STATUS, each once, all with an ERR_ prefix', () => {
    expect(new Set(ERROR_CODES).size).toBe(ERROR_CODES.length);
    expect(ERROR_CODES).toEqual(Object.keys(DEFAULT_STATUS));
    for (const code of ERROR_CODES) expect(code.startsWith('ERR_')).toBe(true);
  });
});
