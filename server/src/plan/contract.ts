import { z } from 'zod';

// API contract of the plan area (İP-46 → server İP-11a, page İP-11b). Doc: docs/api/plan.md.
// URL prefix: /api/plans. This file also holds the building blocks the other user-side contracts share (plan, week,
// day and exercise shapes, risk reasons, suspension info). It imports nothing from feature code (zod only).
// Never read `role`, `status`, `userId`, `approved` or version fields from a request body (KAPSAM § 4.3 K-2).

// ---- Shared primitives -----------------------------------------------------------------------------------------

/** KAPSAM § 4.2 `ExercisePlan.status`. */
export const PLAN_STATUSES = [
  'pending_approval',
  'active',
  'suspended',
  'under_review',
  'completed',
  'terminated',
] as const;
export const planStatus = z.enum(PLAN_STATUSES);
export type PlanStatus = z.infer<typeof planStatus>;

export const painRegion = z.enum(['lower_back', 'neck', 'shoulder', 'knee']);
export const exerciseDifficulty = z.enum(['easy', 'medium', 'hard']);

/** A positive whole number id. */
export const idNumber = z.number().int().positive();
/** Calendar day `YYYY-MM-DD` in Europe/Istanbul (K-10). */
export const calendarDay = z.iso.date();
/** ISO-8601 instant in UTC, e.g. `2027-04-07T06:28:00.000Z`. */
export const instant = z.iso.datetime();
/** Pain and difficulty scale, whole numbers 0-10 (KAPSAM § 6). */
export const scale010 = z.number().int().min(0).max(10);
/** A whole percentage 0-100, rounded (design `ekranlar.md` § 1.1). */
export const percent = z.number().int().min(0).max(100);

/** Path parameter `:planId`. */
export const planIdParams = z.object({ planId: z.coerce.number().int().positive() });

// ---- Shared plan shapes ----------------------------------------------------------------------------------------

/** The short form of a plan. `startDate` / `endDate` are null until the plan is approved (K-10). */
export const planRef = z.object({
  id: idNumber,
  status: planStatus,
  startDate: calendarDay.nullable(),
  endDate: calendarDay.nullable(),
});
export type PlanRef = z.infer<typeof planRef>;

/**
 * One exercise on one plan day. `mode` says how the dose is shown: `reps` = sets x reps, `timed` = sets x
 * durationSeconds. `sets` is always present; of `reps` and `durationSeconds` only the one of the exercise's measure is
 * a number, the other is null (KAPSAM § 6 "Plan sets / reps / duration", K-8).
 * `feedback` is set once the exercise is done. `locked` = the exercise lost approval (K-17): it cannot be marked and is
 * not counted in `doneCount` / `totalCount` anywhere.
 */
export const planDayExercise = z.object({
  id: idNumber, // PlanExercise id
  exerciseId: idNumber,
  name: z.string(), // specialist content, as stored
  region: painRegion,
  difficulty: exerciseDifficulty,
  mode: z.enum(['reps', 'timed']),
  sets: z.number().int().positive(),
  reps: z.number().int().positive().nullable(),
  durationSeconds: z.number().int().positive().nullable(),
  done: z.boolean(),
  locked: z.boolean(),
  feedback: z.object({ pain: scale010, difficulty: scale010 }).nullable(),
});
export type PlanDayExercise = z.infer<typeof planDayExercise>;

/** One day of a week. `exercises` is empty on a rest day (K-10). `date` is a preview while the plan is pending. */
export const planDay = z.object({
  day: z.number().int().min(1).max(7),
  date: calendarDay,
  exercises: z.array(planDayExercise),
});

export const planWeek = z.object({
  week: z.number().int().min(1).max(4),
  days: z.array(planDay).length(7),
});

/**
 * The whole plan: four weeks of seven days. While the plan is `pending_approval`, `startDate` and `endDate` are null
 * and every `date` is the date the day would have if the plan were approved today (K-10). Approval fixes them.
 */
export const planDetail = z.object({
  id: idNumber,
  status: planStatus,
  createdAt: instant,
  startDate: calendarDay.nullable(),
  endDate: calendarDay.nullable(),
  weeks: z.array(planWeek).length(4),
});
export type PlanDetail = z.infer<typeof planDetail>;

/** Done / planned counts of one week, locked exercises left out (K-17). `percent` is 0 when `totalCount` is 0. */
export const weekSummary = z.object({
  week: z.number().int().min(1).max(4),
  startDate: calendarDay,
  endDate: calendarDay,
  doneCount: z.number().int().min(0),
  totalCount: z.number().int().min(0),
  percent,
});
export type WeekSummary = z.infer<typeof weekSummary>;

/** Why the user is told to see a specialist (K-4). Labels of red flags are specialist content, as stored. */
export const riskReason = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('red_flag'), key: z.string(), label: z.string() }),
  z.object({ kind: z.literal('recent_surgery') }),
  z.object({ kind: z.literal('trauma_history') }),
]);
export type RiskReason = z.infer<typeof riskReason>;

/**
 * What suspended a plan (K-13). `reasons` lists each crossed measure with the reported value and the threshold at that
 * time; it is empty when the threshold rule could not be read (the plan was suspended anyway).
 */
export const suspensionInfo = z.object({
  suspendedAt: instant,
  planExerciseId: idNumber,
  exerciseName: z.string(),
  reasons: z.array(
    z.object({
      measure: z.enum(['pain', 'difficulty']),
      value: scale010,
      threshold: scale010,
    }),
  ),
});
export type SuspensionInfo = z.infer<typeof suspensionInfo>;

// ---- POST /api/plans -------------------------------------------------------------------------------------------

/** No fields: the plan is built from the current survey on the server (K-5, K-6). Any key sent is dropped. */
export const createPlanBody = z.object({});

export const createPlanResponse = z.discriminatedUnion('outcome', [
  z.object({ outcome: z.literal('created'), plan: planDetail }),
  z.object({ outcome: z.literal('risky'), reasons: z.array(riskReason).min(1) }),
]);
export type CreatePlanResponse = z.infer<typeof createPlanResponse>;

// ---- GET /api/plans/pending ------------------------------------------------------------------------------------

export const getPendingPlanResponse = z.object({ plan: planDetail.nullable() });

// ---- POST /api/plans/:planId/approve and /reject ---------------------------------------------------------------

export const approvePlanParams = planIdParams;
export const approvePlanResponse = z.object({ plan: planRef });
export const rejectPlanParams = planIdParams;
export const rejectPlanResponse = z.object({ plan: planRef });

// ---- Examples (the JSON of docs/api/plan.md; the shared builder is used by the other areas' examples too) -------

const EXAMPLE_EXERCISES = [
  { exerciseId: 11, name: 'Kedi-deve esnetmesi', region: 'lower_back', difficulty: 'easy', mode: 'reps', durationSeconds: null, sets: 2, reps: 10 },
  { exerciseId: 12, name: 'Köprü kurma', region: 'lower_back', difficulty: 'medium', mode: 'reps', durationSeconds: null, sets: 3, reps: 12 },
  { exerciseId: 21, name: 'Çene içe çekme', region: 'neck', difficulty: 'easy', mode: 'timed', durationSeconds: 30, sets: 2, reps: null },
  { exerciseId: 22, name: 'Boyun yana esnetme', region: 'neck', difficulty: 'easy', mode: 'timed', durationSeconds: 20, sets: 2, reps: null },
] as const;

/** Days 1-7 of a week with exercises: Monday to Thursday and Saturday; Friday and Sunday are rest days. */
const EXERCISE_DAYS = new Set([1, 2, 3, 4, 6]);

function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export { addDays as exampleAddDays };

/**
 * Builds the example plan of the docs: starts on a Monday, five exercise days a week, four exercises a day.
 * `isDone(date, exerciseIndex)` marks exercises done (with pain 2 and difficulty 3); `lockedExerciseId` locks one exercise.
 */
export function examplePlanDetail(options: {
  id: number;
  status: PlanStatus;
  startDate: string;
  /** false: `startDate` / `endDate` stay null (pending plan, the dates are a preview) */
  fixedDates: boolean;
  isDone?: (date: string, exerciseIndex: number) => boolean;
  lockedExerciseId?: number;
}): PlanDetail {
  let nextId = options.id * 1000;
  const weeks = [1, 2, 3, 4].map((week) => ({
    week,
    days: [1, 2, 3, 4, 5, 6, 7].map((day) => {
      const date = addDays(options.startDate, (week - 1) * 7 + day - 1);
      const exercises = EXERCISE_DAYS.has(day)
        ? EXAMPLE_EXERCISES.map((exercise, index) => {
            const done = options.isDone?.(date, index) ?? false;
            return {
              id: nextId++,
              exerciseId: exercise.exerciseId,
              name: exercise.name,
              region: exercise.region,
              difficulty: exercise.difficulty,
              mode: exercise.mode,
              sets: exercise.sets,
              reps: exercise.reps,
              durationSeconds: exercise.durationSeconds,
              done,
              locked: exercise.exerciseId === options.lockedExerciseId,
              feedback: done ? { pain: 2, difficulty: 3 } : null,
            };
          })
        : [];
      return { day, date, exercises };
    }),
  }));
  return {
    id: options.id,
    status: options.status,
    createdAt: `${options.startDate}T06:50:00.000Z`,
    startDate: options.fixedDates ? options.startDate : null,
    endDate: options.fixedDates ? addDays(options.startDate, 27) : null,
    weeks,
  };
}

const pendingExample = examplePlanDetail({ id: 7, status: 'pending_approval', startDate: '2027-03-22', fixedDates: false });

export const examples = {
  createPlanCreated: { outcome: 'created', plan: pendingExample },
  createPlanRisky: {
    outcome: 'risky',
    reasons: [
      { kind: 'red_flag', key: 'night_pain', label: 'Geceleri geçmeyen ağrı' },
      { kind: 'recent_surgery' },
    ],
  },
  getPendingPlan: { plan: pendingExample },
  getPendingPlanNone: { plan: null },
  approvePlan: { plan: { id: 7, status: 'active', startDate: '2027-03-22', endDate: '2027-04-18' } },
  rejectPlan: { plan: { id: 7, status: 'terminated', startDate: null, endDate: null } },
};
