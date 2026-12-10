import type { Message } from './message.ts';

// Texts of the "exercise-day" area (EX-1, EX-2): its package adds them here.
export const exerciseDayStrings = {} as const;

// ERR_ messages owned by this area
export const exerciseDayErrors = {} satisfies Record<string, Message>;
