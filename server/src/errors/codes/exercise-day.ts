// ERR_ codes of the "exercise-day" area with their default HTTP status. Empty until its package adds a code
// (a code named in docs/KAPSAM.md is listed once, here or in base.ts; never in two files).
export const exerciseDayCodes = {} as const satisfies Record<`ERR_${string}`, number>;
