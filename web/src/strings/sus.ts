import type { Message } from './message.ts';

// Texts of the "sus" area (SU-1): its package adds them here.
export const susStrings = {} as const;

// ERR_ messages owned by this area
export const susErrors = {} satisfies Record<string, Message>;
