import type { Message } from './message.ts';

// Texts of the "panel-rules" area (XP-5, XP-6, XP-8): its package adds them here.
export const panelRulesStrings = {} as const;

// ERR_ messages owned by this area
export const panelRulesErrors = {} satisfies Record<string, Message>;
