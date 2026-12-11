import { z } from 'zod';
import {
  calendarDay,
  examplePlanDetail,
  idNumber,
  instant,
  percent,
  planDetail,
  planIdParams,
  planRef,
  riskReason,
  suspensionInfo,
  weekSummary,
} from '../plan/contract.js';

// API contract of the reassessment area (İP-24a → page İP-24b, PL-5 "Planım" and PL-6). Doc: docs/api/reassessment.md.
// URL prefix: /api/reassessment. This area also serves PL-5 "My plan" (current and past plans): the plan area only
// serves the plan that waits for approval (PL-4). KAPSAM K-9, K-10, K-12, K-13, K-14, K-15, K-17.

const counts = {
  doneCount: z.number().int().min(0),
  totalCount: z.number().int().min(0),
  percent,
};

// ---- GET /api/reassessment/my-plan -----------------------------------------------------------------------------

export const getMyPlanQuery = z.object({});

/** A plan with the numbers PL-5 shows. `weekSummaries` has one entry per week (always four). */
export const myPlan = planDetail.extend({
  /** Week 1-4 and day 1-7 of today inside the plan; both null when today is before the start or after the end */
  currentWeek: z.number().int().min(1).max(4).nullable(),
  currentWeekDay: z.number().int().min(1).max(7).nullable(),
  weekSummaries: z.array(weekSummary).length(4),
  ...counts,
});

/** A finished plan in "Geçmiş planlar" (K-15, K-14): `completed`, or `terminated` after it had started. */
export const pastPlanRow = z.object({
  id: idNumber,
  status: z.enum(['completed', 'terminated']),
  startDate: calendarDay,
  endDate: calendarDay,
  ...counts,
});

export const getMyPlanResponse = z.object({
  /** False when the user has no survey yet (PL-5 empty block "Önce sağlık anketini doldurun.") */
  hasSurvey: z.boolean(),
  today: calendarDay,
  /** The open plan (`pending_approval`, `active`, `suspended` or `under_review`), or null when there is none (K-9) */
  plan: myPlan.nullable(),
  /** Finished plans, newest first; empty when there are none */
  pastPlans: z.array(pastPlanRow),
});
export type GetMyPlanResponse = z.infer<typeof getMyPlanResponse>;

// ---- GET /api/reassessment/plans/:planId -----------------------------------------------------------------------

export const getPastPlanParams = planIdParams;

/** A finished plan, read-only (PL-5f). Same shape as `myPlan`; `currentWeek` / `currentWeekDay` are null. */
export const getPastPlanResponse = z.object({
  plan: myPlan.extend({ status: z.enum(['completed', 'terminated']) }),
});

// ---- GET /api/reassessment/status ------------------------------------------------------------------------------

export const getReassessmentStatusQuery = z.object({});

/**
 * PL-6 data. `plan` is the open plan or null. `suspension` is set while the plan is `suspended` or `under_review`.
 * `surveyUpdatedAt` is the time of the newest survey when it was saved after the plan was suspended, else null (K-14).
 * `canReassess` is true only when the plan is `suspended` and `surveyUpdatedAt` is set: the page shows
 * "Yeniden değerlendir" exactly then.
 */
export const getReassessmentStatusResponse = z.object({
  plan: planRef.nullable(),
  suspension: suspensionInfo.nullable(),
  surveyUpdatedAt: instant.nullable(),
  canReassess: z.boolean(),
});
export type GetReassessmentStatusResponse = z.infer<typeof getReassessmentStatusResponse>;

// ---- POST /api/reassessment/start ------------------------------------------------------------------------------

/** No fields: the user's suspended plan and newest survey are used (K-2, K-14). Any key sent is dropped. */
export const startReassessmentBody = z.object({});

const dose = z.object({
  sets: z.number().int().positive(),
  // The value of the exercise's own measure; the other one is null (K-8)
  reps: z.number().int().positive().nullable(),
  durationSeconds: z.number().int().positive().nullable(),
});

/**
 * `outcome`: `resumed` (plan `active` again), `terminated_no_exercises` (nothing left), `terminated_risky` (K-4 risky),
 * `terminated_unassessable` (K-4 unassessable). `changes` lists the exercises that were reduced or removed for the
 * remaining days (empty on a risky or unassessable end). `reasons` is non-empty only for `terminated_risky`.
 */
export const startReassessmentResponse = z.object({
  outcome: z.enum(['resumed', 'terminated_no_exercises', 'terminated_risky', 'terminated_unassessable']),
  plan: planRef,
  changes: z.array(
    z.object({
      planExerciseId: idNumber,
      exerciseName: z.string(),
      /** How the dose is shown: `reps` = sets × reps, `timed` = sets × seconds (same as the plan's exercise `mode`) */
      mode: z.enum(['reps', 'timed']),
      action: z.enum(['reduced', 'removed']),
      before: dose,
      /** null when removed */
      after: dose.nullable(),
      /** Remaining days of the exercise that were changed */
      remainingDays: z.number().int().positive(),
    }),
  ),
  reasons: z.array(riskReason),
});
export type StartReassessmentResponse = z.infer<typeof startReassessmentResponse>;

// ---- Examples (design ekranlar.md § 17-18: 7 April 2027) -------------------------------------------------------

const active = examplePlanDetail({
  id: 7,
  status: 'active',
  startDate: '2027-03-22',
  fixedDates: true,
  isDone: (date, index) =>
    date < '2027-04-06' || (date === '2027-04-06' && index !== 2) || (date === '2027-04-07' && index === 0),
});

const summaries = [
  { week: 1, startDate: '2027-03-22', endDate: '2027-03-28', doneCount: 20, totalCount: 20, percent: 100 },
  { week: 2, startDate: '2027-03-29', endDate: '2027-04-04', doneCount: 20, totalCount: 20, percent: 100 },
  { week: 3, startDate: '2027-04-05', endDate: '2027-04-11', doneCount: 8, totalCount: 20, percent: 40 },
  { week: 4, startDate: '2027-04-12', endDate: '2027-04-18', doneCount: 0, totalCount: 20, percent: 0 },
];

const myPlanExample = {
  ...active,
  currentWeek: 3,
  currentWeekDay: 3,
  weekSummaries: summaries,
  doneCount: 48,
  totalCount: 80,
  percent: 60,
};

const pastPlanExample = examplePlanDetail({
  id: 5,
  status: 'completed',
  startDate: '2027-01-04',
  fixedDates: true,
  isDone: (_date, index) => index !== 3,
});

export const examples = {
  getMyPlan: {
    hasSurvey: true,
    today: '2027-04-07',
    plan: myPlanExample,
    pastPlans: [
      { id: 5, status: 'completed', startDate: '2027-01-04', endDate: '2027-01-31', doneCount: 60, totalCount: 80, percent: 75 },
    ],
  },
  getMyPlanNoPlan: {
    hasSurvey: true,
    today: '2027-04-19',
    plan: null,
    pastPlans: [
      { id: 7, status: 'completed', startDate: '2027-03-22', endDate: '2027-04-18', doneCount: 72, totalCount: 80, percent: 90 },
    ],
  },
  getMyPlanNoSurvey: { hasSurvey: false, today: '2027-03-22', plan: null, pastPlans: [] },
  getPastPlan: {
    plan: {
      ...pastPlanExample,
      currentWeek: null,
      currentWeekDay: null,
      weekSummaries: [
        { week: 1, startDate: '2027-01-04', endDate: '2027-01-10', doneCount: 15, totalCount: 20, percent: 75 },
        { week: 2, startDate: '2027-01-11', endDate: '2027-01-17', doneCount: 15, totalCount: 20, percent: 75 },
        { week: 3, startDate: '2027-01-18', endDate: '2027-01-24', doneCount: 15, totalCount: 20, percent: 75 },
        { week: 4, startDate: '2027-01-25', endDate: '2027-01-31', doneCount: 15, totalCount: 20, percent: 75 },
      ],
      doneCount: 60,
      totalCount: 80,
      percent: 75,
    },
  },
  getReassessmentStatus: {
    plan: { id: 7, status: 'suspended', startDate: '2027-03-22', endDate: '2027-04-18' },
    suspension: {
      suspendedAt: '2027-04-07T06:45:00.000Z',
      planExerciseId: 7049,
      exerciseName: 'Köprü kurma',
      reasons: [{ measure: 'pain', value: 7, threshold: 7 }],
    },
    surveyUpdatedAt: '2027-04-07T07:12:00.000Z',
    canReassess: true,
  },
  getReassessmentStatusNoPlan: { plan: null, suspension: null, surveyUpdatedAt: null, canReassess: false },
  startReassessmentResumed: {
    outcome: 'resumed',
    plan: { id: 7, status: 'active', startDate: '2027-03-22', endDate: '2027-04-18' },
    changes: [
      {
        planExerciseId: 7049,
        exerciseName: 'Köprü kurma',
        mode: 'reps',
        action: 'reduced',
        before: { sets: 3, reps: 12, durationSeconds: null },
        after: { sets: 2, reps: 8, durationSeconds: null },
        remainingDays: 7,
      },
    ],
    reasons: [],
  },
  startReassessmentRisky: {
    outcome: 'terminated_risky',
    plan: { id: 7, status: 'terminated', startDate: '2027-03-22', endDate: '2027-04-18' },
    changes: [],
    reasons: [{ kind: 'red_flag', key: 'night_pain', label: 'Geceleri geçmeyen ağrı' }],
  },
};
