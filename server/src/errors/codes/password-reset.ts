// ERR_ codes of the "password-reset" area with their default HTTP status (a code named in docs/KAPSAM.md is listed
// once, here or in base.ts; never in two files). KAPSAM K-23 names no code; the design needs two messages
// (docs/api/password-reset.md).
export const passwordResetCodes = {
  // The code is wrong and attempts remain
  ERR_RESET_CODE_WRONG: 400,
  // No usable code: expired, used, replaced, attempts used up, or none was asked for
  ERR_RESET_CODE_INVALID: 400,
} as const satisfies Record<`ERR_${string}`, number>;
