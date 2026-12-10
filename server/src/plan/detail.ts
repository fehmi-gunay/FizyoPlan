import { asc, eq } from 'drizzle-orm';
import { readExerciseVersions, readLockedExerciseIds } from '../clinical-data/index.js';
import { db } from '../db/client.js';
import { exercisePlan, planExercise } from '../db/schema/plan.js';
import { addDays, istanbulDate } from '../domain/clinical/index.js';
import { AppError } from '../errors/app-error.js';
import type { PlanDayExercise, PlanDetail } from './contract.js';

type PlanRow = typeof exercisePlan.$inferSelect;

/**
 * DECISION: how `mode` (reps / timed) is derived — chose "an exercise whose repetition limit is at most 5 is timed
 * (a hold)" over adding a column, because the panel's `ExerciseVersion.measure` (İP-15a) is not in this branch and
 * docs/api/plan.md suggests this rule; KAPSAM silent. Replace by `measure` once it is in main.
 */
const TIMED_MAX_REPS = 5;

/** The plan as the API shows it: four weeks of seven days (K-10). Exercise texts are specialist content, as stored. */
export async function loadPlanDetail(plan: PlanRow, now: Date): Promise<PlanDetail> {
  const rows = await db.select().from(planExercise).where(eq(planExercise.planId, plan.id)).orderBy(asc(planExercise.id));
  const versions = await readExerciseVersions(
    db,
    rows.map((row) => ({ exerciseId: row.exerciseId, version: row.exerciseVersion })),
  );
  const byKey = new Map(versions.map((v) => [`${v.id}:${v.version}`, v]));
  // K-17: a locked exercise stays in the plan but cannot be marked
  const locked = await readLockedExerciseIds(db, [...new Set(rows.map((row) => row.exerciseId))]);

  // While the plan waits for approval, the dates are a preview: day 1 = today (K-10)
  const firstDay = plan.startDate ?? istanbulDate(now);
  const weeks = [1, 2, 3, 4].map((week) => ({
    week,
    days: [1, 2, 3, 4, 5, 6, 7].map((day) => ({
      day,
      date: addDays(firstDay, (week - 1) * 7 + day - 1),
      exercises: rows
        .filter((row) => row.week === week && row.day === day)
        .map((row): PlanDayExercise => {
          const version = byKey.get(`${row.exerciseId}:${row.exerciseVersion}`);
          // A plan row always points at a stored version; a missing one is broken data, never shown with defaults
          if (!version) throw new AppError('ERR_INTERNAL');
          return {
            id: row.id,
            exerciseId: row.exerciseId,
            name: version.name,
            region: version.region,
            difficulty: version.difficulty,
            mode: version.repsMax <= TIMED_MAX_REPS ? 'timed' : 'reps',
            sets: row.sets,
            reps: row.reps,
            durationSeconds: row.durationSeconds,
            done: false, // progress records arrive with İP-23a
            locked: locked.has(row.exerciseId),
            feedback: null,
          };
        }),
    })),
  }));
  return {
    id: plan.id,
    status: plan.status,
    createdAt: plan.createdAt.toISOString(),
    startDate: plan.startDate,
    endDate: plan.endDate,
    weeks,
  };
}
