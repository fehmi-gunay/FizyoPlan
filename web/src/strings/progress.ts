import type { Message } from './message.ts';

// Texts of the "progress" area (PR-1): its package adds them here.
export const progressStrings = {} as const;

// ERR_ messages owned by this area
export const progressErrors = {} satisfies Record<string, Message>;
