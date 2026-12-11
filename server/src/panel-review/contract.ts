import { z } from 'zod';

// Contract of docs/api/panel-review.md (KAPSAM § 4.6 K-19, § 6, § 9.3 XP-1, XP-2). Pure schemas: no imports from
// feature code. Nothing here may carry a user's name, email or birth date (K-19): a plan is shown by its user code.

export const PLAN_STATUSES = ['pending_approval', 'active', 'suspended', 'under_review', 'completed', 'terminated'] as const;
export const PLAN_REGIONS = ['lower_back', 'neck', 'shoulder', 'knee'] as const;
export const ACTIVITY_LEVELS = ['low', 'medium', 'high'] as const;
export const REVIEW_DECISIONS = ['suitable', 'not_suitable'] as const;

const isoTime = z.iso.datetime();
// A real calendar day: 2027-02-31 is rejected
const calendarDay = z.iso.date();
const userCode = z.string().regex(/^K-\d{4,}$/);
const listEntry = z.strictObject({ key: z.string(), label: z.string() });

// ---------- requests ----------

export const planIdParams = z.object({ planId: z.coerce.number().int().positive() });

/**
 * XP-1 filters. The API default for `review` is `all`; the page opens with `review=unreviewed` (Fehmi, 2026-12-10).
 * `review` looks at each plan's latest decision (K-19).
 */
export const listQuery = z.object({
  // User code, e.g. "K-0042" or "42"
  q: z.string().trim().max(10).optional(),
  region: z.enum(PLAN_REGIONS).optional(),
  status: z.enum(PLAN_STATUSES).optional(),
  review: z.enum(['all', 'unreviewed', 'not_suitable', 'suitable']).default('all'),
  sort: z.enum(['createdAt', 'userCode']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

/** XP-2 "Kararı kaydet" / "Kaydet": the caller's own decision. Only the fields below are read (K-2, K-19). */
export const decisionBody = z.object({
  decision: z.enum(REVIEW_DECISIONS),
  // Optional; an empty text is stored as no note (KAPSAM § 6: at most 500 characters)
  // Counted in characters (code points), not UTF-16 units: an emoji is one character, as in the database column
  note: z
    .string()
    .trim()
    .check((ctx) => {
      if ([...ctx.value].length > 500) {
        ctx.issues.push({ code: 'too_big', origin: 'string', maximum: 500, inclusive: true, input: ctx.value });
      }
    })
    .optional(),
});

// ---------- responses ----------

const progress = z.strictObject({
  // Plan items done / planned, locked items left out (K-17, K-20); percent is whole, rounded
  done: z.number().int().min(0),
  total: z.number().int().min(0),
  percent: z.number().int().min(0).max(100),
});

export const planListItem = z.strictObject({
  planId: z.number().int().positive(),
  userCode,
  regions: z.array(z.enum(PLAN_REGIONS)).min(1),
  status: z.enum(PLAN_STATUSES),
  createdAt: isoTime,
  // null while the plan has not started (pending_approval): the page shows "Başlamadı"
  progress: progress.nullable(),
  // The newest decision of any expert; null = "İncelenmedi"
  latestDecision: z.strictObject({ decision: z.enum(REVIEW_DECISIONS), decidedAt: isoTime }).nullable(),
});

export const listResponse = z.strictObject({
  items: z.array(planListItem),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().min(0),
  // Every plan, ignoring the filters: "37 plan · 6'sı incelenmedi", chips "İncelenmedi · 6" and "Uygun değil · 3"
  summary: z.strictObject({
    total: z.number().int().min(0),
    unreviewed: z.number().int().min(0),
    notSuitable: z.number().int().min(0),
  }),
});

const planItem = z.strictObject({
  planExerciseId: z.number().int().positive(),
  exercise: z.strictObject({ id: z.number().int().positive(), name: z.string(), version: z.number().int().min(1) }),
  sets: z.number().int().min(1),
  // The value of the exercise's own measure; the other one is null (K-8)
  reps: z.number().int().min(1).nullable(),
  durationSeconds: z.number().int().min(1).nullable(),
  // Approval removed: shown but not counted (K-17)
  locked: z.boolean(),
  done: z.boolean(),
  markedAt: isoTime.nullable(),
  pain: z.number().int().min(0).max(10).nullable(),
  difficulty: z.number().int().min(0).max(10).nullable(),
  note: z.string().max(500).nullable(),
});

const planDay = z.strictObject({
  day: z.number().int().min(1).max(7),
  // Calendar day in Europe/Istanbul; null until the plan is approved and has a start date
  date: calendarDay.nullable(),
  // Empty = rest day
  items: z.array(planItem),
});

export const decisionEntry = z.strictObject({
  decision: z.enum(REVIEW_DECISIONS),
  note: z.string().nullable(),
  // When this expert last saved or changed the decision
  decidedAt: isoTime,
  expert: z.strictObject({ displayName: z.string() }),
  // The caller's own decision (always false for an admin)
  mine: z.boolean(),
});

export const decisionsResponse = z.strictObject({ decisions: z.array(decisionEntry) });

export const planResponse = z.strictObject({
  planId: z.number().int().positive(),
  userCode,
  status: z.enum(PLAN_STATUSES),
  regions: z.array(z.enum(PLAN_REGIONS)).min(1),
  createdAt: isoTime,
  // null until the user approves the plan
  startDate: calendarDay.nullable(),
  endDate: calendarDay.nullable(),
  progress: progress.nullable(),
  lastMarkedAt: isoTime.nullable(),
  // Only while status is `suspended` (K-13): which feedback crossed which threshold
  suspension: z
    .strictObject({
      day: calendarDay,
      exerciseName: z.string(),
      pain: z.number().int().min(0).max(10),
      difficulty: z.number().int().min(0).max(10),
      painThreshold: z.number().int().min(0).max(10),
      difficultyThreshold: z.number().int().min(0).max(10),
    })
    .nullable(),
  // Always 4 weeks of 7 days, as built; locked items stay in place
  weeks: z.array(z.strictObject({ week: z.number().int().min(1).max(4), days: z.array(planDay).length(7) })).length(4),
  // The survey the plan was built from, as it was then (not the user's newest survey)
  survey: z.strictObject({
    savedAt: isoTime,
    age: z.number().int().min(18).max(100),
    heightCm: z.number().int(),
    weightKg: z.number(),
    activityLevel: z.enum(ACTIVITY_LEVELS),
    painRegions: z.array(z.enum(PLAN_REGIONS)),
    chronicConditions: z.array(listEntry),
    redFlags: z.array(listEntry),
    recentSurgery: z.boolean(),
    traumaHistory: z.boolean(),
  }),
  // Every expert's current decision, newest first; the caller's own has `mine: true`
  decisions: z.array(decisionEntry),
});

export type ListQuery = z.infer<typeof listQuery>;
export type DecisionBody = z.infer<typeof decisionBody>;
export type ListResponse = z.infer<typeof listResponse>;
export type PlanResponse = z.infer<typeof planResponse>;
export type DecisionsResponse = z.infer<typeof decisionsResponse>;

// ---------- examples (documentation only) ----------

type PlanDay = z.infer<typeof planDay>;
type PlanItem = z.infer<typeof planItem>;

const bridge = { id: 12, name: 'Köprü kurma', version: 2 };
const neckTurn = { id: 27, name: 'Boyun döndürme', version: 1 };

function item(planExerciseId: number, exercise: PlanItem['exercise'], patch: Partial<PlanItem>): PlanItem {
  return {
    planExerciseId,
    exercise,
    sets: 2,
    reps: 10,
    durationSeconds: null,
    locked: false,
    done: true,
    markedAt: '2027-03-22T16:10:00.000Z',
    pain: 2,
    difficulty: 3,
    note: null,
    ...patch,
  };
}

/** Start 2027-03-22 (Monday). Exercises on day 1, 3 and 5 of every week; the first two weeks and Monday of week 3 done. */
function example42Weeks(): PlanResponse['weeks'] {
  const start = Date.UTC(2027, 2, 22);
  let planExerciseId = 100;
  return [1, 2, 3, 4].map((week) => ({
    week,
    days: Array.from({ length: 7 }, (_unused, index): PlanDay => {
      const day = index + 1;
      const date = new Date(start + ((week - 1) * 7 + index) * 86_400_000).toISOString().slice(0, 10);
      if (day !== 1 && day !== 3 && day !== 5) return { day, date, items: [] };
      planExerciseId += 1;
      const done = week < 3 || (week === 3 && day === 1);
      const extra: Partial<PlanItem> = done
        ? { markedAt: `${date}T16:10:00.000Z`, ...(week === 2 && day === 3 ? { note: 'Son setlerde belimde hafif çekilme oldu.' } : {}) }
        : { done: false, markedAt: null, pain: null, difficulty: null };
      return { day, date, items: [item(planExerciseId, week % 2 === 0 && day === 5 ? neckTurn : bridge, extra)] };
    }),
  }));
}

/** The exact JSON of docs/api/panel-review.md (checked by tests/contracts/panel-review.test.ts). */
export const examples = {
  listQuery: { review: 'unreviewed', sort: 'createdAt', order: 'desc', page: 1, pageSize: 20 },
  list: {
    items: [
      {
        planId: 57,
        userCode: 'K-0057',
        regions: ['shoulder', 'knee'],
        status: 'pending_approval',
        createdAt: '2027-04-07T06:12:00.000Z',
        progress: null,
        latestDecision: null,
      },
      {
        planId: 42,
        userCode: 'K-0042',
        regions: ['lower_back', 'neck'],
        status: 'active',
        createdAt: '2027-03-22T08:30:00.000Z',
        progress: { done: 7, total: 12, percent: 58 },
        latestDecision: null,
      },
    ],
    page: 1,
    pageSize: 20,
    total: 2,
    summary: { total: 37, unreviewed: 6, notSuitable: 3 },
  },
  plan: {
    planId: 42,
    userCode: 'K-0042',
    status: 'active',
    regions: ['lower_back', 'neck'],
    createdAt: '2027-03-22T08:30:00.000Z',
    startDate: '2027-03-22',
    endDate: '2027-04-18',
    progress: { done: 7, total: 12, percent: 58 },
    lastMarkedAt: '2027-04-05T16:10:00.000Z',
    suspension: null,
    weeks: example42Weeks(),
    survey: {
      savedAt: '2027-03-22T08:20:00.000Z',
      age: 52,
      heightCm: 165,
      weightKg: 72,
      activityLevel: 'low',
      painRegions: ['lower_back', 'neck'],
      chronicConditions: [],
      redFlags: [],
      recentSurgery: false,
      traumaHistory: false,
    },
    decisions: [
      {
        decision: 'suitable',
        note: 'Dozlar kademeli artıyor; bel ve boyun dengeli.',
        decidedAt: '2027-04-07T06:40:00.000Z',
        expert: { displayName: 'Dr. Fzt. Elif Kara' },
        mine: true,
      },
      {
        decision: 'not_suitable',
        note: null,
        decidedAt: '2027-03-30T11:00:00.000Z',
        expert: { displayName: 'Fzt. Deniz Uçar' },
        mine: false,
      },
    ],
  },
  decisionBody: { decision: 'suitable', note: 'Dozlar kademeli artıyor; bel ve boyun dengeli.' },
  decisions: {
    decisions: [
      {
        decision: 'suitable',
        note: 'Dozlar kademeli artıyor; bel ve boyun dengeli.',
        decidedAt: '2027-04-07T06:40:00.000Z',
        expert: { displayName: 'Dr. Fzt. Elif Kara' },
        mine: true,
      },
      {
        decision: 'not_suitable',
        note: null,
        decidedAt: '2027-03-30T11:00:00.000Z',
        expert: { displayName: 'Fzt. Deniz Uçar' },
        mine: false,
      },
    ],
  },
  suspension: {
    day: '2027-04-06',
    exerciseName: 'Boyun yana esnetme',
    pain: 8,
    difficulty: 5,
    painThreshold: 7,
    difficultyThreshold: 9,
  },
} satisfies Record<string, unknown>;
