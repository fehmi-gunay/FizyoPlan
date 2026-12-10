// What went wrong with an approve / remove-approval press on the detail page
export const ErrorKind = { Conflict: 'conflict', Other: 'other' } as const;

export type ActionError = { kind: typeof ErrorKind.Conflict } | { kind: typeof ErrorKind.Other; error: unknown };
