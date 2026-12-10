import type { Message } from './message.ts';

// Texts of the "password-reset" area (AU-3, AU-4, AU-5): its package adds them here.
export const resetStrings = {} as const;

// ERR_ messages owned by this area
export const resetErrors = {} satisfies Record<string, Message>;
