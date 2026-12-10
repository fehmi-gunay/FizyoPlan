import { eq, sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import { progressRecord } from '../db/schema/exercise-day.js';
import { exercise } from '../db/schema/exercise.js';
import { planReview } from '../db/schema/panel-review.js';
import { exercisePlan, planExercise, PLAN_STATUSES } from '../db/schema/plan.js';
import { susResponse } from '../db/schema/sus.js';
import { addDays, istanbulDate, susDistribution, susStatistics } from '../domain/clinical/index.js';
import { AppError } from '../errors/app-error.js';
import { SUS_BENCHMARK, SUS_TARGET_N, type StatisticsResponse } from './contract.js';

/** Percent with one decimal (K-20); null when there is nothing to divide by. */
function percentOf(part: number, whole: number): number | null {
  return whole === 0 ? null : Math.round((part / whole) * 1000) / 10;
}

const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits;

/** U (Denklem 3, K-20): every reviewed plan counts once, by its latest expert decision. */
async function readU(): Promise<StatisticsResponse['success']['u']> {
  const rows = await db
    .select({ planId: planReview.planId, decision: planReview.decision, updatedAt: planReview.updatedAt, id: planReview.id })
    .from(planReview);
  const latest = new Map<number, { decision: string; updatedAt: number; id: number }>();
  for (const row of rows) {
    const time = row.updatedAt.getTime();
    const seen = latest.get(row.planId);
    if (!seen || time > seen.updatedAt || (time === seen.updatedAt && row.id > seen.id)) {
      latest.set(row.planId, { decision: row.decision, updatedAt: time, id: row.id });
    }
  }
  const suitablePlans = [...latest.values()].filter((entry) => entry.decision === 'suitable').length;
  return { reviewedPlans: latest.size, suitablePlans, percent: percentOf(suitablePlans, latest.size) };
}

/**
 * D (Denklem 4, K-20): done items / planned items whose day has come (Istanbul), over plans that reached `active`
 * (approved: they have a start date), locked items (exercise approval removed) left out.
 */
async function readD(today: string): Promise<StatisticsResponse['success']['d']> {
  const rows = await db
    .select({
      status: exercisePlan.status,
      startDate: exercisePlan.startDate,
      endDate: exercisePlan.endDate,
      week: planExercise.week,
      day: planExercise.day,
      done: progressRecord.done,
    })
    .from(planExercise)
    .innerJoin(exercisePlan, eq(exercisePlan.id, planExercise.planId))
    .innerJoin(exercise, eq(exercise.id, planExercise.exerciseId))
    .leftJoin(progressRecord, eq(progressRecord.planExerciseId, planExercise.id))
    .where(sql`${exercisePlan.startDate} is not null and ${exercise.approvalRemoved} = false`);
  let plannedItems = 0;
  let doneItems = 0;
  for (const row of rows) {
    if (!row.startDate || row.status === 'pending_approval') continue;
    // DECISION: which plans count as "ended" (all items planned) — chose completed or past its end date over also
    // `terminated`, because a plan stopped midway should not be charged for days that never came; KAPSAM silent.
    const ended = row.status === 'completed' || (row.endDate !== null && row.endDate < today);
    const itemDate = addDays(row.startDate, (row.week - 1) * 7 + row.day - 1);
    if (!ended && itemDate > today) continue;
    plannedItems += 1;
    if (row.done === true) doneItems += 1;
  }
  return { plannedItems, doneItems, percent: percentOf(doneItems, plannedItems) };
}

async function readSus(): Promise<StatisticsResponse['sus']> {
  const rows = await db.select({ score: susResponse.score }).from(susResponse);
  const scores = rows.map((row) => row.score);
  const stats = susStatistics(scores);
  return {
    n: scores.length,
    target: SUS_TARGET_N,
    benchmark: SUS_BENCHMARK,
    stats: stats
      ? {
          mean: round(stats.mean, 4),
          sd: round(stats.sd, 4),
          t: stats.t === null ? null : round(stats.t, 4),
          df: stats.df,
          p: stats.p === null ? null : round(stats.p, 6),
          result: stats.result,
        }
      : null,
    distribution: stats ? (susDistribution(scores) as unknown as NonNullable<StatisticsResponse['sus']['distribution']>) : null,
  };
}

async function readPlans(): Promise<StatisticsResponse['plans']> {
  const rows = await db.select({ status: exercisePlan.status, count: sql<number>`count(*)` }).from(exercisePlan).groupBy(exercisePlan.status);
  const byStatus = Object.fromEntries(PLAN_STATUSES.map((status) => [status, 0])) as StatisticsResponse['plans']['byStatus'];
  for (const row of rows) byStatus[row.status] = Number(row.count);
  return { total: Object.values(byStatus).reduce((sum, value) => sum + value, 0), byStatus };
}

/** GET /api/admin/statistics: totals only, never a person's score, answers or name (K-19, K-21). */
export async function readStatistics(now: Date): Promise<StatisticsResponse> {
  try {
    const today = istanbulDate(now);
    const [u, d, sus, plans] = await Promise.all([readU(), readD(today), readSus(), readPlans()]);
    return { generatedAt: now.toISOString(), success: { u, d }, sus, plans };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('ERR_DB_CONNECTION'); // never the original message (K-26)
  }
}
