import type { Message } from './message.ts';

// Texts of the "landing" area (LA-1, AU-6): its package adds them here.
export const landingStrings = {} as const;

// ERR_ messages owned by this area
export const landingErrors = {} satisfies Record<string, Message>;
