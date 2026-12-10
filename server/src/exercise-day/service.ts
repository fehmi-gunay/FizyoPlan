import { and, eq } from 'drizzle-orm';
import { readClinicalRules, readExerciseVersions, readLockedExerciseIds } from '../clinical-data/index.js';
import { db } from '../db/client.js';
import { feedback, progressRecord } from '../db/schema/exercise-day.js';
import { exercise, exerciseVersion } from '../db/schema/exercise.js';
import { exercisePlan, planExercise } from '../db/schema/plan.js';
import {
  addDays,
  checkCompletion,
  evaluateSuspension,
  istanbulDate,
  type ClinicalRule,
} from '../domain/clinical/index.js';
import { readThresholds } from '../domain/clinical/rule-data.js';
import { AppError } from '../errors/app-error.js';
import type { CompleteExerciseBody, CompleteExerciseResponse, GetExerciseDayResponse } from './contract.js';
import { readPlanExercisesForCompletion } from './marks.js';

type PlanRow = typeof exercisePlan.$inferSelect;
type PlanExerciseRow = typeof planExercise.$inferSelect;

interface Owned {
  plan: PlanRow;
  row: PlanExerciseRow;
}

/** The plan exercise of this user. Another user's row and an unknown id answer the same ERR_FORBIDDEN (K-2, K-12). */
async function loadOwned(userId: number, planExerciseId: number): Promise<Owned> {
  const [found] = await db
    .select({ plan: exercisePlan, row: planExercise })
    .from(planExercise)
    .innerJoin(exercisePlan, eq(exercisePlan.id, planExercise.planId))
    .where(and(eq(planExercise.id, planExerciseId), eq(exercisePlan.userId, userId)))
    .limit(1);
  if (!found) throw new AppError('ERR_FORBIDDEN');
  return found;
}

/** The calendar day (Istanbul, K-10) of a plan exercise, and the plan's last day. */
function datesOf({ plan, row }: Owned): { date: string; endDate: string } {
  // An active plan always has its dates (they are set on approval, K-10)
  if (!plan.startDate || !plan.endDate) throw new AppError('ERR_INTERNAL');
  return { date: addDays(plan.startDate, (row.week - 1) * 7 + row.day - 1), endDate: plan.endDate };
}

/**
 * K-12: the plan must be `active`, the day must have come (day 1 ... today; past days stay open until the end date).
 * Throws ERR_INVALID_STATE otherwise.
 */
function assertOpenDay(owned: Owned, now: Date): { date: string; endDate: string; today: string } {
  if (owned.plan.status !== 'active') throw new AppError('ERR_INVALID_STATE');
  const { date, endDate } = datesOf(owned);
  const today = istanbulDate(now);
  if (date > today || today > endDate) throw new AppError('ERR_INVALID_STATE');
  return { date, endDate, today };
}

async function readRules(): Promise<ClinicalRule[] | null> {
  try {
    return await readClinicalRules(db);
  } catch {
    // K-13: rules that cannot be read mean "unreadable", never an error that blocks saving the feedback
    return null;
  }
}

/** Steps are stored as one text; one line per step, empty lines dropped. */
function splitSteps(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export async function getExerciseDay(userId: number, planExerciseId: number, now: Date): Promise<GetExerciseDayResponse> {
  try {
    return await readExerciseDay(userId, planExerciseId, now);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('ERR_DB_CONNECTION'); // never the original message: it may carry health data (K-26)
  }
}

async function readExerciseDay(userId: number, planExerciseId: number, now: Date): Promise<GetExerciseDayResponse> {
  const owned = await loadOwned(userId, planExerciseId);
  const { date, endDate, today } = assertOpenDay(owned, now);
  const { row } = owned;
  const [version] = await readExerciseVersions(db, [{ exerciseId: row.exerciseId, version: row.exerciseVersion }]);
  if (!version) throw new AppError('ERR_INTERNAL');
  const locked = (await readLockedExerciseIds(db, [row.exerciseId])).has(row.exerciseId);
  // How the dose is shown comes from the version's own `measure` (reps -> sets x reps, duration -> timed)
  const [measured] = await db
    .select({ measure: exerciseVersion.measure })
    .from(exerciseVersion)
    .where(and(eq(exerciseVersion.exerciseId, row.exerciseId), eq(exerciseVersion.version, row.exerciseVersion)))
    .limit(1);
  const [mark] = await db
    .select({ pain: feedback.pain, difficulty: feedback.difficulty, note: feedback.note, recordedAt: feedback.recordedAt })
    .from(feedback)
    .where(eq(feedback.planExerciseId, row.id))
    .limit(1);
  const thresholds = readThresholds(await readRules());
  return {
    planExercise: {
      id: row.id,
      planId: row.planId,
      week: row.week,
      weekDay: row.day,
      date,
      isToday: date === today,
      planEndDate: endDate,
      mode: measured?.measure === 'duration' ? 'timed' : 'reps',
      sets: row.sets,
      reps: row.reps,
      durationSeconds: row.durationSeconds,
      done: mark !== undefined,
      locked,
      canMark: mark === undefined && !locked,
      feedback: mark
        ? { pain: mark.pain, difficulty: mark.difficulty, note: mark.note, recordedAt: mark.recordedAt.toISOString() }
        : null,
      thresholds: thresholds ? { pain: thresholds.painThreshold, difficulty: thresholds.difficultyThreshold } : null,
      exercise: {
        id: row.exerciseId,
        name: version.name,
        region: version.region,
        difficulty: version.difficulty,
        // K-17: a locked exercise shows only its warning, no video and no steps
        description: locked ? null : version.description,
        steps: locked ? null : splitSteps(version.steps),
        videoUrl: locked ? null : version.videoUrl,
      },
    },
  };
}

/**
 * Marks one exercise done (K-12) and runs the suspension (K-13) and completion (K-15) checks in the same transaction.
 * The user comes from the session; thresholds come from the rule, never from the request (K-2, K-13).
 */
function isDuplicateEntry(error: unknown): boolean {
  const code = (value: unknown): unknown => (typeof value === 'object' && value !== null ? (value as { code?: unknown }).code : undefined);
  const cause = typeof error === 'object' && error !== null ? (error as { cause?: unknown }).cause : undefined;
  return code(error) === 'ER_DUP_ENTRY' || code(cause) === 'ER_DUP_ENTRY';
}

export async function completeExercise(
  userId: number,
  planExerciseId: number,
  body: CompleteExerciseBody,
  now: Date,
): Promise<CompleteExerciseResponse> {
  try {
    return await save(userId, planExerciseId, body, now);
  } catch (error) {
    if (error instanceof AppError) throw error;
    // K-12 "only once": the unique index caught a second concurrent mark of the same exercise
    if (isDuplicateEntry(error)) throw new AppError('ERR_INVALID_STATE');
    throw new AppError('ERR_DB_CONNECTION'); // nothing was saved; never the original message (K-26)
  }
}

async function save(userId: number, planExerciseId: number, body: CompleteExerciseBody, now: Date): Promise<CompleteExerciseResponse> {
  const owned = await loadOwned(userId, planExerciseId);
  assertOpenDay(owned, now);
  const { row } = owned;
  const [version] = await readExerciseVersions(db, [{ exerciseId: row.exerciseId, version: row.exerciseVersion }]);
  if (!version) throw new AppError('ERR_INTERNAL');
  const rules = await readRules();
  const thresholds = readThresholds(rules);
  const note = body.note?.trim() ? body.note.trim() : null;

  return db.transaction(async (tx) => {
    // The plan row is locked, so two requests of one plan (a double tap, a suspension meanwhile) run one after the other
    const [plan] = await tx.select().from(exercisePlan).where(eq(exercisePlan.id, row.planId)).for('update');
    if (!plan) throw new AppError('ERR_FORBIDDEN');
    const fresh: Owned = { plan, row };
    assertOpenDay(fresh, now);

    // K-17: a locked exercise cannot be marked
    const [head] = await tx.select({ approvalRemoved: exercise.approvalRemoved }).from(exercise).where(eq(exercise.id, row.exerciseId));
    if (!head || head.approvalRemoved) throw new AppError('ERR_INVALID_STATE');

    // K-12: only once
    const [existing] = await tx.select({ id: progressRecord.id }).from(progressRecord).where(eq(progressRecord.planExerciseId, row.id));
    if (existing) throw new AppError('ERR_INVALID_STATE');

    const verdict = evaluateSuspension({ planStatus: 'active', pain: body.pain, difficulty: body.difficulty, rules });
    if (verdict.kind === 'invalid_state' || verdict.kind === 'invalid_input') throw new AppError(verdict.code);
    const suspend = verdict.kind === 'suspend';

    await tx.insert(progressRecord).values({
      planId: plan.id,
      planExerciseId: row.id,
      recordedAt: now,
      done: true,
      suspendedPlan: suspend,
      suspendPainThreshold: suspend && thresholds ? thresholds.painThreshold : null,
      suspendDifficultyThreshold: suspend && thresholds ? thresholds.difficultyThreshold : null,
    });
    await tx.insert(feedback).values({
      planId: plan.id,
      planExerciseId: row.id,
      recordedAt: now,
      pain: body.pain,
      difficulty: body.difficulty,
      note,
    });

    const saved = { planExerciseId: row.id, pain: body.pain, difficulty: body.difficulty, note, recordedAt: now.toISOString() };

    if (suspend) {
      // K-13: a threshold wins over completion, also for the last open exercise
      await tx.update(exercisePlan).set({ status: 'suspended' }).where(and(eq(exercisePlan.id, plan.id), eq(exercisePlan.status, 'active')));
      const reasons: { measure: 'pain' | 'difficulty'; value: number; threshold: number }[] = [];
      if (thresholds) {
        for (const measure of verdict.triggers) {
          reasons.push({
            measure,
            value: measure === 'pain' ? body.pain : body.difficulty,
            threshold: measure === 'pain' ? thresholds.painThreshold : thresholds.difficultyThreshold,
          });
        }
      }
      return {
        feedback: saved,
        plan: { id: plan.id, status: 'suspended' as const },
        suspension: { suspendedAt: now.toISOString(), planExerciseId: row.id, exerciseName: version.name, reasons },
      };
    }

    // K-15: every unlocked exercise done completes the plan (this one counts as done); locked ones do not count (K-17)
    const all = await readPlanExercisesForCompletion(plan.id, tx); // the transaction sees the mark just inserted
    const completion = checkCompletion({ status: 'active', planExercises: all, endDate: plan.endDate!, now });
    if (completion.kind === 'completed') {
      await tx.update(exercisePlan).set({ status: 'completed' }).where(and(eq(exercisePlan.id, plan.id), eq(exercisePlan.status, 'active')));
      return { feedback: saved, plan: { id: plan.id, status: 'completed' as const }, suspension: null };
    }
    return { feedback: saved, plan: { id: plan.id, status: 'active' as const }, suspension: null };
  });
}
