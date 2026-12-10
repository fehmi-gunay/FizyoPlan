import type { Message } from './message.ts';

// Texts of the "profile" area (ST-1, ST-2, ST-3): its package adds them here.
export const profileStrings = {} as const;

// ERR_ messages owned by this area
export const profileErrors = {} satisfies Record<string, Message>;
