// ERR_ codes of the "admin" area with their default HTTP status (a code named in docs/KAPSAM.md is listed once, here
// or in base.ts; never in two files). None of these is named in KAPSAM (docs/api/admin.md "New error codes").
export const adminCodes = {
  // K-24: every route but three while a temporary password stands (all areas, through the gate in auth/middleware.ts)
  ERR_PASSWORD_CHANGE_REQUIRED: 403,
  // K-24: the new password must differ from the temporary one
  ERR_PASSWORD_SAME_AS_TEMPORARY: 400,
  // The expert account was saved, the temporary password email could not be sent
  ERR_EMAIL_NOT_SENT: 503,
} as const satisfies Record<`ERR_${string}`, number>;
