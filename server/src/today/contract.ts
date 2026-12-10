import { z } from 'zod';
import {
  calendarDay,
  examplePlanDetail,
  idNumber,
  percent,
  planDayExercise,
  planRef,
  suspensionInfo,
  weekSummary,
} from '../plan/contract.js';

// API contract of the today area (İP-12a → page İP-12b, TD-1). Doc: docs/api/today.md. URL prefix: /api/today.
// KAPSAM § 4.5, K-9, K-10, K-12, K-13, K-15, K-17, K-21 (offer flag only).

/** One exercise of a day, with the day it belongs to. */
export const todayExercise = planDayExercise.extend({
  date: calendarDay,
  week: z.number().int().min(1).max(4),
  /** Day of the plan, 1-28 */
  day: z.number().int().min(1).max(28),
});

/** One day of the week strip. `total` excludes locked exercises; `total` 0 on a rest day. */
export const weekStripDay = z.object({
  date: calendarDay,
  total: z.number().int().min(0),
  done: z.number().int().min(0),
  isToday: z.boolean(),
});

/** The "Bu hafta" card: the week summary plus its seven days. */
export const todayWeek = weekSummary.extend({ days: z.array(weekStripDay).length(7) });

/** `susOffer` is true when the SUS offer card must be shown (K-21): see docs/api/sus.md. Same on every state. */
const base = { date: calendarDay, susOffer: z.boolean() };

export const getTodayQuery = z.object({});

export const getTodayResponse = z.discriminatedUnion('state', [
  z.object({ state: z.literal('no_survey'), ...base }),
  z.object({ state: z.literal('no_plan'), ...base }),
  z.object({ state: z.literal('pending_approval'), ...base, plan: planRef }),
  z.object({
    state: z.literal('active'),
    ...base,
    plan: planRef,
    week: z.number().int().min(1).max(4),
    /** Day of the plan, 1-28 */
    day: z.number().int().min(1).max(28),
    isRestDay: z.boolean(),
    /** Today's exercises, in display order: the next one first, then pending ones in plan order, locked ones, done ones last */
    exercises: z.array(todayExercise),
    /** Id of the first pending exercise that is not locked, null when nothing is left today */
    nextPlanExerciseId: idNumber.nullable(),
    /** Today's done / planned counts, locked exercises left out (K-17) */
    doneCount: z.number().int().min(0),
    totalCount: z.number().int().min(0),
    /** Not done exercises of the past days of this week, newest day first (locked ones left out) */
    missedThisWeek: z.array(todayExercise),
    /** Exercise count of tomorrow; null on the last day of the plan */
    tomorrowExerciseCount: z.number().int().min(0).nullable(),
    thisWeek: todayWeek,
  }),
  z.object({
    state: z.literal('suspended'),
    ...base,
    plan: planRef,
    suspension: suspensionInfo,
    /** True when a survey was saved after the plan was suspended (K-14): the page then opens PL-6b */
    surveyUpdated: z.boolean(),
    /** null when today is after the plan's last day */
    thisWeek: todayWeek.nullable(),
  }),
  z.object({ state: z.literal('under_review'), ...base, plan: planRef }),
  z.object({
    state: z.literal('completed'),
    ...base,
    plan: planRef,
    summary: z.object({
      doneCount: z.number().int().min(0),
      totalCount: z.number().int().min(0),
      percent,
    }),
  }),
]);
export type GetTodayResponse = z.infer<typeof getTodayResponse>;

// ---- Examples (design ekranlar.md § 4: Ayşe on Wednesday 7 April 2027, 3rd week, 3rd day) -----------------------

const plan = examplePlanDetail({
  id: 7,
  status: 'active',
  startDate: '2027-03-22',
  fixedDates: true,
  isDone: (date, index) =>
    date < '2027-04-06' || (date === '2027-04-06' && index !== 2) || (date === '2027-04-07' && index === 0),
});

function exercisesOn(date: string) {
  const found: z.infer<typeof todayExercise>[] = [];
  for (const week of plan.weeks) {
    for (const day of week.days) {
      if (day.date !== date) continue;
      const planDay = (week.week - 1) * 7 + day.day;
      for (const exercise of day.exercises) found.push({ ...exercise, date, week: week.week, day: planDay });
    }
  }
  return found;
}

const planRefActive = { id: 7, status: 'active', startDate: '2027-03-22', endDate: '2027-04-18' } as const;
const stripDays = ['2027-04-05', '2027-04-06', '2027-04-07', '2027-04-08', '2027-04-09', '2027-04-10', '2027-04-11'].map(
  (date) => {
    const list = exercisesOn(date);
    return { date, total: list.length, done: list.filter((e) => e.done).length, isToday: date === '2027-04-07' };
  },
);
// After the Köprü kurma mark that suspended the plan, two of today's four exercises are done
const suspendedStripDays = stripDays.map((day) => (day.isToday ? { ...day, done: 2 } : day));
const week3 = { week: 3, startDate: '2027-04-05', endDate: '2027-04-11', doneCount: 8, totalCount: 20, percent: 40 };

// Display order: next (Köprü kurma) first, pending in plan order, done last
const todayList = exercisesOn('2027-04-07');
const todayOrdered = [todayList[1]!, todayList[2]!, todayList[3]!, todayList[0]!];

export const examples = {
  noSurvey: { state: 'no_survey', date: '2027-03-22', susOffer: false },
  noPlan: { state: 'no_plan', date: '2027-03-22', susOffer: false },
  pendingApproval: {
    state: 'pending_approval',
    date: '2027-03-22',
    susOffer: false,
    plan: { id: 7, status: 'pending_approval', startDate: null, endDate: null },
  },
  active: {
    state: 'active',
    date: '2027-04-07',
    susOffer: true,
    plan: planRefActive,
    week: 3,
    day: 17,
    isRestDay: false,
    exercises: todayOrdered,
    nextPlanExerciseId: todayList[1]!.id,
    doneCount: 1,
    totalCount: 4,
    missedThisWeek: [exercisesOn('2027-04-06')[2]!],
    tomorrowExerciseCount: 4,
    thisWeek: { ...week3, days: stripDays },
  },
  suspended: {
    state: 'suspended',
    date: '2027-04-07',
    susOffer: false,
    plan: { id: 7, status: 'suspended', startDate: '2027-03-22', endDate: '2027-04-18' },
    suspension: {
      suspendedAt: '2027-04-07T06:45:00.000Z',
      planExerciseId: todayList[1]!.id,
      exerciseName: 'Köprü kurma',
      reasons: [{ measure: 'pain', value: 7, threshold: 7 }],
    },
    surveyUpdated: false,
    thisWeek: { ...week3, doneCount: 9, percent: 45, days: suspendedStripDays },
  },
  underReview: {
    state: 'under_review',
    date: '2027-04-07',
    susOffer: false,
    plan: { id: 7, status: 'under_review', startDate: '2027-03-22', endDate: '2027-04-18' },
  },
  completed: {
    state: 'completed',
    date: '2027-04-19',
    susOffer: true,
    plan: { id: 7, status: 'completed', startDate: '2027-03-22', endDate: '2027-04-18' },
    summary: { doneCount: 72, totalCount: 80, percent: 90 },
  },
};
