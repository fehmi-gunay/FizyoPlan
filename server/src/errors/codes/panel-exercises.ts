// ERR_ codes of the "panel-exercises" area with their default HTTP status (a code named in docs/KAPSAM.md is listed
// once, here or in base.ts; never in two files). İP-16a (panel-rules) reuses ERR_VERSION_CONFLICT.
export const panelExercisesCodes = {
  // KAPSAM § 4.6 K-16: the version the form was opened on is not the current one; the answer carries `conflict`
  ERR_VERSION_CONFLICT: 409,
} as const satisfies Record<`ERR_${string}`, number>;
