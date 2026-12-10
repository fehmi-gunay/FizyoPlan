import { and, asc, eq, inArray } from 'drizzle-orm';
import { readExerciseVersions, readLockedExerciseIds } from '../clinical-data/index.js';
import { db } from '../db/client.js';
import { exerciseVersion } from '../db/schema/exercise.js';
import { exercisePlan, planExercise } from '../db/schema/plan.js';
import { addDays, istanbulDate } from '../domain/clinical/index.js';
import { readDoneMarks } from '../exercise-day/marks.js';
import { AppError } from '../errors/app-error.js';
import type { PlanDayExercise, PlanDetail } from './contract.js';

type PlanRow = typeof exercisePlan.$inferSelect;

/** The plan as the API shows it: four weeks of seven days (K-10). Exercise texts are specialist content, as stored. */
export async function loadPlanDetail(plan: PlanRow, now: Date): Promise<PlanDetail> {
  const rows = await db.select().from(planExercise).where(eq(planExercise.planId, plan.id)).orderBy(asc(planExercise.id));
  const versions = await readExerciseVersions(
    db,
    rows.map((row) => ({ exerciseId: row.exerciseId, version: row.exerciseVersion })),
  );
  const byKey = new Map(versions.map((v) => [`${v.id}:${v.version}`, v]));
  // How the dose is shown comes from the version's own `measure` (reps -> sets x reps, duration -> timed)
  const exerciseIds = [...new Set(rows.map((row) => row.exerciseId))];
  const measures =
    exerciseIds.length === 0
      ? []
      : await db
          .select({ exerciseId: exerciseVersion.exerciseId, version: exerciseVersion.version, measure: exerciseVersion.measure })
          .from(exerciseVersion)
          .where(and(inArray(exerciseVersion.exerciseId, exerciseIds)));
  const measureOf = new Map(measures.map((m) => [`${m.exerciseId}:${m.version}`, m.measure]));
  // K-17: a locked exercise stays in the plan but cannot be marked
  const locked = await readLockedExerciseIds(db, [...new Set(rows.map((row) => row.exerciseId))]);

  const marks = await readDoneMarks(plan.id);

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
            mode: measureOf.get(`${row.exerciseId}:${row.exerciseVersion}`) === 'duration' ? 'timed' : 'reps',
            sets: row.sets,
            reps: row.reps,
            durationSeconds: row.durationSeconds,
            done: marks.has(row.id),
            locked: locked.has(row.exerciseId),
            feedback: marks.get(row.id) ?? null,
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
