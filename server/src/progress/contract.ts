import { z } from 'zod';
import { calendarDay, percent, planStatus, scale010 } from '../plan/contract.js';

// API contract of the progress area (İP-25a → page İP-25b, PR-1). Doc: docs/api/progress.md. URL prefix: /api/progress.
// KAPSAM K-12, K-13, K-15, K-17, K-20 (the user's view of D).

const count = z.number().int().min(0);
/** A daily average, 0-10 with at most one decimal place */
const average010 = z
  .number()
  .min(0)
  .max(10)
  .refine((value) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-9);

export const getProgressQuery = z.object({});

const weekRow = z.object({
  week: z.number().int().min(1).max(4),
  startDate: calendarDay,
  endDate: calendarDay,
  /** `current` = today is in this week; `past` = ended, or the plan is finished (completed / terminated, even early); `upcoming` = not started ("Henüz başlamadı") */
  state: z.enum(['current', 'past', 'upcoming']),
  doneCount: count,
  totalCount: count,
  percent,
});

/** The progress page. `state` tells which block the page shows; `plan`, `summary`, `weeks` and `series` are null / empty for `no_plan`. */
export const getProgressResponse = z.discriminatedUnion('state', [
  z.object({
    /** No plan at all, or the only plan was never approved (PR-1d "Henüz planınız yok.") */
    state: z.literal('no_plan'),
    /** True when the user has a survey (the page then offers "Plan oluştur"), false when not ("Anketi doldur") */
    hasSurvey: z.boolean(),
  }),
  z.object({
    /** A plan waits for approval (PR-1d "Planınız onayınızı bekliyor.") */
    state: z.literal('pending_approval'),
    planId: z.number().int().positive(),
  }),
  z.object({
    /** The open plan, or the latest finished one when none is open */
    state: z.literal('plan'),
    today: calendarDay,
    plan: z.object({
      id: z.number().int().positive(),
      // A plan waiting for approval has its own state, so it is not valid here
      status: planStatus.exclude(['pending_approval']),
      startDate: calendarDay,
      endDate: calendarDay,
      /** Week 1-4 and day 1-7 of today; null when the plan is finished (completed / terminated) or today is after its end */
      currentWeek: z.number().int().min(1).max(4).nullable(),
      currentWeekDay: z.number().int().min(1).max(7).nullable(),
    }),
    summary: z.object({
      /** Done / all plan exercises, locked ones left out, rounded (K-17, K-20) */
      percent,
      doneCount: count,
      totalCount: count,
      /** Planned up to and including today (all of them on a finished plan); locked ones left out */
      plannedUntilTodayCount: count,
      /** Days with at least one marked exercise */
      exerciseDayCount: count,
    }),
    weeks: z.array(weekRow).length(4),
    /** One point per exercise day with at least one mark, oldest first: the day's average, one decimal */
    series: z.array(
      z.object({
        date: calendarDay,
        pain: average010,
        difficulty: average010,
      }),
    ),
    /** The K-13 threshold values for the chart lines; null when the rule cannot be read */
    thresholds: z.object({ pain: scale010, difficulty: scale010 }).nullable(),
  }),
]);
export type GetProgressResponse = z.infer<typeof getProgressResponse>;

// ---- Examples (design ekranlar.md § 19: Ayşe on 7 April 2027) --------------------------------------------------

export const examples = {
  getProgress: {
    state: 'plan',
    today: '2027-04-07',
    plan: { id: 7, status: 'active', startDate: '2027-03-22', endDate: '2027-04-18', currentWeek: 3, currentWeekDay: 3 },
    summary: { percent: 51, doneCount: 41, totalCount: 80, plannedUntilTodayCount: 52, exerciseDayCount: 13 },
    weeks: [
      { week: 1, startDate: '2027-03-22', endDate: '2027-03-28', state: 'past', doneCount: 17, totalCount: 20, percent: 85 },
      { week: 2, startDate: '2027-03-29', endDate: '2027-04-04', state: 'past', doneCount: 16, totalCount: 20, percent: 80 },
      { week: 3, startDate: '2027-04-05', endDate: '2027-04-11', state: 'current', doneCount: 8, totalCount: 20, percent: 40 },
      { week: 4, startDate: '2027-04-12', endDate: '2027-04-18', state: 'upcoming', doneCount: 0, totalCount: 20, percent: 0 },
    ],
    series: [
      { date: '2027-03-22', pain: 3.8, difficulty: 5.0 },
      { date: '2027-03-23', pain: 3.5, difficulty: 4.8 },
      { date: '2027-03-24', pain: 3.3, difficulty: 4.5 },
      { date: '2027-04-06', pain: 2.3, difficulty: 3.3 },
      { date: '2027-04-07', pain: 2.0, difficulty: 3.0 },
    ],
    thresholds: { pain: 7, difficulty: 9 },
  },
  getProgressNoMarks: {
    state: 'plan',
    today: '2027-03-22',
    plan: { id: 7, status: 'active', startDate: '2027-03-22', endDate: '2027-04-18', currentWeek: 1, currentWeekDay: 1 },
    summary: { percent: 0, doneCount: 0, totalCount: 80, plannedUntilTodayCount: 4, exerciseDayCount: 0 },
    weeks: [
      { week: 1, startDate: '2027-03-22', endDate: '2027-03-28', state: 'current', doneCount: 0, totalCount: 20, percent: 0 },
      { week: 2, startDate: '2027-03-29', endDate: '2027-04-04', state: 'upcoming', doneCount: 0, totalCount: 20, percent: 0 },
      { week: 3, startDate: '2027-04-05', endDate: '2027-04-11', state: 'upcoming', doneCount: 0, totalCount: 20, percent: 0 },
      { week: 4, startDate: '2027-04-12', endDate: '2027-04-18', state: 'upcoming', doneCount: 0, totalCount: 20, percent: 0 },
    ],
    series: [],
    thresholds: { pain: 7, difficulty: 9 },
  },
  getProgressNoPlan: { state: 'no_plan', hasSurvey: true },
  getProgressPending: { state: 'pending_approval', planId: 7 },
};
