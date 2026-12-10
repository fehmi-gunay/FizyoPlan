import { and, asc, desc, eq, inArray, isNotNull } from 'drizzle-orm';
import { readClinicalRules, readLockedExerciseIds } from '../clinical-data/index.js';
import { db } from '../db/client.js';
import { exercisePlan, OPEN_PLAN_STATUSES, planExercise } from '../db/schema/plan.js';
import { healthSurvey } from '../db/schema/survey.js';
import { istanbulDate } from '../domain/clinical/index.js';
import { readThresholds } from '../domain/clinical/rule-data.js';
import { AppError } from '../errors/app-error.js';
import { readDoneMarks } from '../exercise-day/marks.js';
import { closePlanIfOver } from '../plan/close.js';
import { buildProgress } from './build.js';
import type { GetProgressResponse } from './contract.js';

/** GET /api/progress for one user (K-2: own data only). Anything unexpected becomes ERR_DB_CONNECTION, never its message (K-26). */
export async function resolveProgress(userId: number, now: Date): Promise<GetProgressResponse> {
  try {
    return await resolve(userId, now);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('ERR_DB_CONNECTION');
  }
}

async function resolve(userId: number, now: Date): Promise<GetProgressResponse> {
  const today = istanbulDate(now);

  // K-9 (KAPSAM § 9.2): the open plan comes first; with none open, the latest plan that was started (approved: it has a start date)
  const [open] = await db
    .select()
    .from(exercisePlan)
    .where(and(eq(exercisePlan.userId, userId), inArray(exercisePlan.status, [...OPEN_PLAN_STATUSES])))
    .orderBy(desc(exercisePlan.id))
    .limit(1);
  if (open?.status === 'pending_approval') return { state: 'pending_approval', planId: open.id };

  const started =
    open ??
    (
      await db
        .select()
        .from(exercisePlan)
        .where(and(eq(exercisePlan.userId, userId), isNotNull(exercisePlan.startDate)))
        .orderBy(desc(exercisePlan.id))
        .limit(1)
    )[0];

  if (!started) {
    const [survey] = await db.select({ id: healthSurvey.id }).from(healthSurvey).where(eq(healthSurvey.userId, userId)).limit(1);
    return { state: 'no_plan', hasSurvey: survey !== undefined };
  }

  const plan = await closePlanIfOver(started, now); // K-15 first
  const rows = await db.select().from(planExercise).where(eq(planExercise.planId, plan.id)).orderBy(asc(planExercise.id));
  const locked = await readLockedExerciseIds(db, [...new Set(rows.map((row) => row.exerciseId))]);
  const marks = await readDoneMarks(plan.id);

  return buildProgress(
    // `started` has a start date; an end date is set together with it (K-10)
    { id: plan.id, status: plan.status as Exclude<typeof plan.status, 'pending_approval'>, startDate: plan.startDate!, endDate: plan.endDate! },
    rows.map((row) => ({ planExerciseId: row.id, week: row.week, day: row.day, locked: locked.has(row.exerciseId) })),
    marks,
    today,
    await readThresholdLines(),
  );
}

/** K-13 threshold values for the chart lines; null when there is no readable threshold rule. A database error is not swallowed (503). */
async function readThresholdLines(): Promise<{ pain: number; difficulty: number } | null> {
  const thresholds = readThresholds(await readClinicalRules(db));
  return thresholds ? { pain: thresholds.painThreshold, difficulty: thresholds.difficultyThreshold } : null;
}
