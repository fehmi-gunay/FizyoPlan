import type { Message } from './message.ts';

// Texts of the "panel-exercises" area (XP-3, XP-4, XP-7): its package adds them here.
export const panelExercisesStrings = {} as const;

// ERR_ messages owned by this area
export const panelExercisesErrors = {} satisfies Record<string, Message>;
