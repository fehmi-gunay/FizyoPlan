import { z } from 'zod';
import { calendarDay, instant } from '../plan/contract.js';

// API contract of the SUS area (İP-36a → page İP-36b, SU-1 and the offer card on TD-1). Doc: docs/api/sus.md.
// URL prefix: /api/sus. KAPSAM § 4.7 K-21. The score (Denklem 5) is computed on the server and is never part of any
// user-side answer: the user never sees it (Fehmi, 2026-12-10). The item texts (SUS-TR) live in the web strings.

/**
 * `not_offered`: the plan has not been active for 7 days and has not ended. `offered`: the offer card shows on Today.
 * `snoozed`: "Sonra" was pressed today (Europe/Istanbul), the card is hidden until `snoozedUntil`; the survey still opens
 * from Profile. `answered`: done, once only.
 */
export const susStatusValue = z.enum(['not_offered', 'offered', 'snoozed', 'answered']);

/** Also embedded in GET /api/profile. */
export const susStatus = z.object({
  status: susStatusValue,
  /** First day the offer card shows again; set only while `snoozed` */
  snoozedUntil: calendarDay.nullable(),
  /** Set only when `answered` */
  answeredAt: instant.nullable(),
});
export type SusStatus = z.infer<typeof susStatus>;

// ---- GET /api/sus/status ---------------------------------------------------------------------------------------

export const getSusStatusQuery = z.object({});
export const getSusStatusResponse = susStatus;

// ---- POST /api/sus/answers -------------------------------------------------------------------------------------

/** Ten answers in item order (index 0 = item 1), each a whole number 1-5. No score, no user id (K-2, K-21). */
export const submitSusBody = z.object({
  answers: z.array(z.number().int().min(1).max(5)).length(10),
});
export type SubmitSusBody = z.infer<typeof submitSusBody>;

/** The answer carries no score. */
export const submitSusResponse = z.object({ answeredAt: instant });

// ---- POST /api/sus/snooze --------------------------------------------------------------------------------------

/** No fields. */
export const snoozeSusBody = z.object({});
export const snoozeSusResponse = z.object({
  status: z.literal('snoozed'),
  snoozedUntil: calendarDay,
});

// ---- Examples --------------------------------------------------------------------------------------------------

export const examples = {
  getSusStatusOffered: { status: 'offered', snoozedUntil: null, answeredAt: null },
  getSusStatusSnoozed: { status: 'snoozed', snoozedUntil: '2027-04-08', answeredAt: null },
  getSusStatusAnswered: { status: 'answered', snoozedUntil: null, answeredAt: '2027-04-07T07:30:00.000Z' },
  getSusStatusNotOffered: { status: 'not_offered', snoozedUntil: null, answeredAt: null },
  submitSusBody: { answers: [4, 2, 4, 1, 4, 2, 5, 2, 4, 2] },
  submitSus: { answeredAt: '2027-04-07T07:30:00.000Z' },
  snoozeSus: { status: 'snoozed', snoozedUntil: '2027-04-08' },
};
