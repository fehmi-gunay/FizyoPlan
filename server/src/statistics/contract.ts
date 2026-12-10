import { z } from 'zod';

// Contract of docs/api/statistics.md (KAPSAM § 4.6 K-20, § 4.7 K-21, § 9.4 AD-5). Pure schemas: no imports from
// feature code. Only totals: never a person's score, answer or name (K-19, K-21).

export const PLAN_STATUSES = ['pending_approval', 'active', 'suspended', 'under_review', 'completed', 'terminated'] as const;
/** K-21: the t-test compares the mean with this value. */
export const SUS_BENCHMARK = 68;
/** K-21: the target number of answers, shown as a note while n is below it. */
export const SUS_TARGET_N = 15;

const isoTime = z.iso.datetime();
const count = z.number().int().min(0);

// ---------- response ----------

const percent = z.number().min(0).max(100);

export const statisticsResponse = z.strictObject({
  // When the numbers were calculated (the page shows it in the header: "7 Nisan 2027, 09:50")
  generatedAt: isoTime,
  success: z.strictObject({
    // U = plans reviewed as suitable / plans reviewed, by each plan's latest expert decision (K-20)
    u: z.strictObject({
      reviewedPlans: count,
      suitablePlans: count,
      // One decimal; null while no plan is reviewed ("Henüz yok")
      percent: percent.nullable(),
    }),
    // D = done plan exercises / planned ones whose day has come, over plans that reached `active`, locked items left
    // out (K-20)
    d: z.strictObject({
      plannedItems: count,
      doneItems: count,
      // One decimal; null while no plan has been active ("Henüz yok")
      percent: percent.nullable(),
    }),
  }),
  sus: z.strictObject({
    // Answers so far
    n: count,
    target: z.literal(SUS_TARGET_N),
    benchmark: z.literal(SUS_BENCHMARK),
    // Null while n < 2 (K-21)
    stats: z
      .strictObject({
        mean: z.number().min(0).max(100),
        // Sample standard deviation (n - 1)
        sd: z.number().min(0),
        // (mean - 68) / (sd / sqrt(n)); null when sd is 0 (undefined)
        t: z.number().nullable(),
        // n - 1
        df: z.number().int().min(1),
        // Two-sided p-value; null when t is null
        p: z.number().min(0).max(1).nullable(),
        // Alpha = 0.05: "higher" / "lower" than 68 when p < 0.05 (by the sign of t), else "no_difference"; null when p is null
        result: z.enum(['higher', 'lower', 'no_difference']).nullable(),
      })
      .nullable(),
    // Always these six 10-point ranges in ascending order; null while n < 2
    distribution: z
      .tuple([
        z.strictObject({ min: z.literal(0), max: z.literal(49.9), count }),
        z.strictObject({ min: z.literal(50), max: z.literal(59.9), count }),
        z.strictObject({ min: z.literal(60), max: z.literal(69.9), count }),
        z.strictObject({ min: z.literal(70), max: z.literal(79.9), count }),
        z.strictObject({ min: z.literal(80), max: z.literal(89.9), count }),
        z.strictObject({ min: z.literal(90), max: z.literal(100), count }),
      ])
      .nullable(),
  }),
  plans: z.strictObject({
    total: count,
    // Every status is present, also with 0
    byStatus: z.strictObject({
      pending_approval: count,
      active: count,
      suspended: count,
      under_review: count,
      completed: count,
      terminated: count,
    }),
  }),
});

export type StatisticsResponse = z.infer<typeof statisticsResponse>;

/** The exact JSON of docs/api/statistics.md (checked by tests/contracts/statistics.test.ts). */
export const examples = {
  statistics: {
    generatedAt: '2027-04-07T06:50:00.000Z',
    success: {
      u: { reviewedPlans: 31, suitablePlans: 28, percent: 90.3 },
      d: { plannedItems: 1486, doneItems: 1204, percent: 81 },
    },
    sus: {
      n: 9,
      target: 15,
      benchmark: 68,
      stats: { mean: 77.8, sd: 7.35, t: 4, df: 8, p: 0.0039, result: 'higher' },
      distribution: [
        { min: 0, max: 49.9, count: 0 },
        { min: 50, max: 59.9, count: 0 },
        { min: 60, max: 69.9, count: 1 },
        { min: 70, max: 79.9, count: 4 },
        { min: 80, max: 89.9, count: 3 },
        { min: 90, max: 100, count: 1 },
      ],
    },
    plans: {
      total: 37,
      byStatus: { pending_approval: 2, active: 18, suspended: 1, under_review: 0, completed: 9, terminated: 7 },
    },
  },
  empty: {
    generatedAt: '2027-03-01T08:00:00.000Z',
    success: {
      u: { reviewedPlans: 0, suitablePlans: 0, percent: null },
      d: { plannedItems: 0, doneItems: 0, percent: null },
    },
    sus: { n: 0, target: 15, benchmark: 68, stats: null, distribution: null },
    plans: {
      total: 0,
      byStatus: { pending_approval: 0, active: 0, suspended: 0, under_review: 0, completed: 0, terminated: 0 },
    },
  },
} satisfies Record<string, unknown>;
