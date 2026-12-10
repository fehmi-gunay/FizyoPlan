import type { Message } from './message.ts';

// Texts of the "admin" area (AD-1 to AD-4): its package adds them here.
export const adminStrings = {} as const;

// ERR_ messages owned by this area
export const adminErrors = {} satisfies Record<string, Message>;
