import type { Message } from './message.ts';

// Texts of the "panel-review" area (XP-1, XP-2): its package adds them here.
export const panelReviewStrings = {} as const;

// ERR_ messages owned by this area
export const panelReviewErrors = {} satisfies Record<string, Message>;
