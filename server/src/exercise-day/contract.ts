import { z } from 'zod';
import {
  calendarDay,
  exerciseDifficulty,
  idNumber,
  instant,
  painRegion,
  scale010,
  suspensionInfo,
} from '../plan/contract.js';

// API contract of the exercise-day area (İP-23a → page İP-23b, EX-1 and EX-2). Doc: docs/api/exercise-day.md.
// URL prefix: /api/exercise-day. KAPSAM K-12, K-13, K-17, K-28.

/** Path parameter `:planExerciseId` (the id of one exercise on one plan day). */
export const exerciseDayParams = z.object({ planExerciseId: z.coerce.number().int().positive() });

// ---- GET /api/exercise-day/:planExerciseId ---------------------------------------------------------------------

export const getExerciseDayParams = exerciseDayParams;

/**
 * `exercise.description`, `steps` and `videoUrl` are null while `locked` is true: a locked exercise shows only its
 * warning, no video and no steps (K-17, Fehmi 2026-12-09).
 */
export const getExerciseDayResponse = z.object({
  planExercise: z.object({
    id: idNumber,
    planId: idNumber,
    /** Plan week 1-4 and day of that week 1-7 (the page shows "3. hafta, 3. gün" from `week` and `weekDay`) */
    week: z.number().int().min(1).max(4),
    weekDay: z.number().int().min(1).max(7),
    date: calendarDay,
    isToday: z.boolean(),
    /** Last day of the plan; "plan bitene kadar açık" (EX-1e) */
    planEndDate: calendarDay,
    mode: z.enum(['reps', 'timed']),
    sets: z.number().int().positive(),
    /** The value of a reps exercise (`mode` reps); null for a timed one (K-8, KAPSAM § 6) */
    reps: z.number().int().positive().nullable(),
    /** Seconds, the value of a timed exercise (`mode` timed); null for a reps exercise */
    durationSeconds: z.number().int().positive().nullable(),
    done: z.boolean(),
    locked: z.boolean(),
    /** True when "Tamamladım" may be shown: not done, not locked (the plan is active and the day has come, else the request fails) */
    canMark: z.boolean(),
    /** Set when done */
    feedback: z
      .object({
        pain: scale010,
        difficulty: scale010,
        note: z.string().nullable(),
        recordedAt: instant,
      })
      .nullable(),
    /** The current threshold values for the EX-2 warnings (K-13); null when the rule cannot be read */
    thresholds: z.object({ pain: scale010, difficulty: scale010 }).nullable(),
    exercise: z.object({
      id: idNumber,
      name: z.string(),
      region: painRegion,
      difficulty: exerciseDifficulty,
      description: z.string().nullable(),
      /** Steps in order; the stored step text split by line, empty lines dropped */
      steps: z.array(z.string()).nullable(),
      /** An `https://` address (KAPSAM § 6) */
      videoUrl: z.string().nullable(),
    }),
  }),
});
export type GetExerciseDayResponse = z.infer<typeof getExerciseDayResponse>;

// ---- POST /api/exercise-day/:planExerciseId/complete -----------------------------------------------------------

export const completeExerciseParams = exerciseDayParams;

/** KAPSAM § 6: pain and difficulty whole numbers 0-10, both required; note optional, at most 500 characters. */
export const completeExerciseBody = z.object({
  pain: scale010,
  difficulty: scale010,
  note: z.string().max(500).optional(),
});
export type CompleteExerciseBody = z.infer<typeof completeExerciseBody>;

/**
 * `plan.status` is the status after the save: `active`, `suspended` (a threshold was crossed, K-13) or `completed`
 * (the last open exercise was done, K-15). `suspension` is set exactly when `plan.status` is `suspended`.
 */
export const completeExerciseResponse = z.object({
  feedback: z.object({
    planExerciseId: idNumber,
    pain: scale010,
    difficulty: scale010,
    note: z.string().nullable(),
    recordedAt: instant,
  }),
  plan: z.object({ id: idNumber, status: z.enum(['active', 'suspended', 'completed']) }),
  suspension: suspensionInfo.nullable(),
}).refine((value) => (value.plan.status === 'suspended') === (value.suspension !== null));
export type CompleteExerciseResponse = z.infer<typeof completeExerciseResponse>;

// ---- Examples (design ekranlar.md § 10-11) ---------------------------------------------------------------------

const bridge = {
  id: 7049,
  planId: 7,
  week: 3,
  weekDay: 3,
  date: '2027-04-07',
  isToday: true,
  planEndDate: '2027-04-18',
  mode: 'reps',
  sets: 3,
  reps: 12,
  durationSeconds: null,
  done: false,
  locked: false,
  canMark: true,
  feedback: null,
  thresholds: { pain: 7, difficulty: 9 },
  exercise: {
    id: 12,
    name: 'Köprü kurma',
    region: 'lower_back',
    difficulty: 'medium',
    description: 'Kalça ve bel kaslarını güçlendiren köprü hareketi.',
    steps: [
      'Sırtüstü uzanın, dizlerinizi bükün, ayak tabanlarınızı kalça genişliğinde yere basın.',
      'Kollarınız yanlarda, avuçlarınız yere dönük dursun.',
      'Karnınızı hafifçe sıkın ve kalçanızı, omuzlarınızla dizleriniz düz bir çizgi olana kadar kaldırın.',
      '2 saniye bekleyin, sonra kalçanızı yavaşça indirin.',
      'Ağrınız artarsa durun.',
    ],
    videoUrl: 'https://videos.fizyoplan.example/kopru-kurma.mp4',
  },
};

export const examples = {
  getExerciseDay: { planExercise: bridge },
  getExerciseDayDone: {
    planExercise: {
      ...bridge,
      id: 7048,
      done: true,
      canMark: false,
      feedback: { pain: 2, difficulty: 3, note: null, recordedAt: '2027-04-07T06:28:00.000Z' },
    },
  },
  getExerciseDayLocked: {
    planExercise: {
      ...bridge,
      id: 7051,
      locked: true,
      canMark: false,
      mode: 'timed',
      sets: 2,
      reps: null,
      durationSeconds: 25,
      exercise: {
        id: 22,
        name: 'Boyun yana esnetme',
        region: 'neck',
        difficulty: 'easy',
        description: null,
        steps: null,
        videoUrl: null,
      },
    },
  },
  completeExercise: {
    feedback: { planExerciseId: 7049, pain: 3, difficulty: 4, note: null, recordedAt: '2027-04-07T07:15:00.000Z' },
    plan: { id: 7, status: 'active' },
    suspension: null,
  },
  completeExerciseSuspended: {
    feedback: {
      planExerciseId: 7049,
      pain: 7,
      difficulty: 4,
      note: 'Kalçamı kaldırınca belime batma oldu.',
      recordedAt: '2027-04-07T06:45:00.000Z',
    },
    plan: { id: 7, status: 'suspended' },
    suspension: {
      suspendedAt: '2027-04-07T06:45:00.000Z',
      planExerciseId: 7049,
      exerciseName: 'Köprü kurma',
      reasons: [{ measure: 'pain', value: 7, threshold: 7 }],
    },
  },
};
