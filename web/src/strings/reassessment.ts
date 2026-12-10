import type { Message } from './message.ts';

// Texts of the "reassessment" area (PL-6): its package adds them here.
export const reassessmentStrings = {} as const;

// ERR_ messages owned by this area
export const reassessmentErrors = {} satisfies Record<string, Message>;
