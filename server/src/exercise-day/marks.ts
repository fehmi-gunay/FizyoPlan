import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { readExerciseVersions } from '../clinical-data/index.js';
import { db } from '../db/client.js';
import { feedback, progressRecord } from '../db/schema/exercise-day.js';
import { exercise } from '../db/schema/exercise.js';
import { planExercise } from '../db/schema/plan.js';
import type { PlanExercise } from '../domain/clinical/index.js';

/** The pool or an open transaction: inside a transaction the reads must use it (own snapshot, no second connection). */
export type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

// Reads of the done marks of a plan (K-12, K-15, K-17), shared by the today page, the plan page and the marking service.

/** Pain and difficulty of every done exercise of a plan, by PlanExercise id. */
export async function readDoneMarks(planId: number, executor: Executor = db): Promise<Map<number, { pain: number; difficulty: number }>> {
  const rows = await executor
    .select({ planExerciseId: feedback.planExerciseId, pain: feedback.pain, difficulty: feedback.difficulty })
    .from(feedback)
    .innerJoin(progressRecord, eq(progressRecord.planExerciseId, feedback.planExerciseId))
    .where(and(eq(feedback.planId, planId), eq(progressRecord.done, true)));
  return new Map(rows.map((row) => [row.planExerciseId, { pain: row.pain, difficulty: row.difficulty }]));
}

/** Every exercise of a plan in the shape the clinical core wants (K-15), `locked` from the exercise's approval (K-17). */
export async function readPlanExercisesForCompletion(planId: number, executor: Executor = db): Promise<PlanExercise[]> {
  const rows = await executor.select().from(planExercise).where(eq(planExercise.planId, planId)).orderBy(asc(planExercise.id));
  const exerciseIds = [...new Set(rows.map((row) => row.exerciseId))];
  const lockedRows =
    exerciseIds.length === 0
      ? []
      : await executor
          .select({ id: exercise.id })
          .from(exercise)
          .where(and(inArray(exercise.id, exerciseIds), eq(exercise.approvalRemoved, true)));
  const locked = new Set(lockedRows.map((r) => r.id));
  const marks = await readDoneMarks(planId, executor);
  return rows.map((row) => ({
    id: row.id,
    exerciseId: row.exerciseId,
    exerciseVersion: row.exerciseVersion,
    week: row.week,
    day: row.day,
    sets: row.sets,
    reps: row.reps,
    durationSeconds: row.durationSeconds,
    done: marks.has(row.id),
    locked: locked.has(row.exerciseId),
  }));
}

export interface SuspensionRecord {
  recordedAt: Date;
  planExerciseId: number;
  exerciseName: string;
  pain: number;
  difficulty: number;
  /** The thresholds in force when the plan was suspended; null when the rule could not be read (K-13). */
  thresholds: { pain: number; difficulty: number } | null;
  reasons: { measure: 'pain' | 'difficulty'; value: number; threshold: number }[];
}

/**
 * The feedback that suspended the plan (K-13): the newest progress record flagged `suspendedPlan`. Null when there is
 * none. `reasons` are the measures that reached the thresholds stored with the record; empty when the rule was unreadable.
 */
export async function readSuspension(planId: number): Promise<SuspensionRecord | null> {
  const [row] = await db
    .select({
      recordedAt: progressRecord.recordedAt,
      planExerciseId: progressRecord.planExerciseId,
      exerciseId: planExercise.exerciseId,
      exerciseVersion: planExercise.exerciseVersion,
      painThreshold: progressRecord.suspendPainThreshold,
      difficultyThreshold: progressRecord.suspendDifficultyThreshold,
      pain: feedback.pain,
      difficulty: feedback.difficulty,
    })
    .from(progressRecord)
    .innerJoin(feedback, eq(feedback.planExerciseId, progressRecord.planExerciseId))
    .innerJoin(planExercise, eq(planExercise.id, progressRecord.planExerciseId))
    .where(and(eq(progressRecord.planId, planId), eq(progressRecord.suspendedPlan, true)))
    .orderBy(desc(progressRecord.recordedAt), desc(progressRecord.id))
    .limit(1);
  if (!row) return null;
  const [version] = await readExerciseVersions(db, [{ exerciseId: row.exerciseId, version: row.exerciseVersion }]);
  const reasons: SuspensionRecord['reasons'] = [];
  if (row.painThreshold !== null && row.pain >= row.painThreshold) {
    reasons.push({ measure: 'pain', value: row.pain, threshold: row.painThreshold });
  }
  if (row.difficultyThreshold !== null && row.difficulty >= row.difficultyThreshold) {
    reasons.push({ measure: 'difficulty', value: row.difficulty, threshold: row.difficultyThreshold });
  }
  const thresholds =
    row.painThreshold !== null && row.difficultyThreshold !== null ? { pain: row.painThreshold, difficulty: row.difficultyThreshold } : null;
  return {
    recordedAt: row.recordedAt,
    planExerciseId: row.planExerciseId,
    exerciseName: version?.name ?? '',
    pain: row.pain,
    difficulty: row.difficulty,
    thresholds,
    reasons,
  };
}

/** Done counts per plan id, locked exercises left out (K-17, K-20). */
export async function countDonePerPlan(planIds: readonly number[]): Promise<Map<number, number>> {
  if (planIds.length === 0) return new Map();
  const rows = await db
    .select({ planId: progressRecord.planId, done: sql<number>`count(*)` })
    .from(progressRecord)
    .innerJoin(planExercise, eq(planExercise.id, progressRecord.planExerciseId))
    .innerJoin(exercise, eq(exercise.id, planExercise.exerciseId))
    .where(and(inArray(progressRecord.planId, [...planIds]), eq(progressRecord.done, true), eq(exercise.approvalRemoved, false)))
    .groupBy(progressRecord.planId);
  return new Map(rows.map((row) => [row.planId, Number(row.done)]));
}

export interface FullMark {
  pain: number;
  difficulty: number;
  note: string | null;
  recordedAt: Date;
}

/** Feedback of every done exercise of a plan with its time and note (expert panel, K-19, K-20), by PlanExercise id. */
export async function readFullMarks(planId: number): Promise<Map<number, FullMark>> {
  const rows = await db
    .select({ planExerciseId: feedback.planExerciseId, pain: feedback.pain, difficulty: feedback.difficulty, note: feedback.note, recordedAt: feedback.recordedAt })
    .from(feedback)
    .where(eq(feedback.planId, planId));
  return new Map(rows.map((row) => [row.planExerciseId, row]));
}
