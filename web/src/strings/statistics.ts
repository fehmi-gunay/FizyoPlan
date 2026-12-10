import type { Message } from './message.ts';

// Texts of the "statistics" area (AD-5): its package adds them here.
export const statisticsStrings = {} as const;

// ERR_ messages owned by this area
export const statisticsErrors = {} satisfies Record<string, Message>;
