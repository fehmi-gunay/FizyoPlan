import type { Express } from 'express';
import { feedback, progressRecord } from '../../src/db/schema/exercise-day.js';
import { planReview } from '../../src/db/schema/panel-review.js';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { susResponse, susSnooze } from '../../src/db/schema/sus.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { createStatisticsRouter } from '../../src/statistics/router.js';
import { createSusRouter } from '../../src/sus/router.js';
import { buildTestApp } from '../helpers/test-app.js';
import { clearTables, db } from '../helpers/test-db.js';
import { FIXED_NOW, resetPlanTables, seedSurvey } from '../plan/helpers.js';

export { FIXED_NOW };

/** FIXED_NOW is 2027-03-15 13:00 in Istanbul. */
export function appAt(now: Date = FIXED_NOW) {
  return buildTestApp({
    routes: (app: Express) => {
      mountRouter(app, '/api/sus', createSusRouter({ now: () => now }));
      mountRouter(app, '/api/admin/statistics', createStatisticsRouter({ now: () => now }));
    },
  });
}

export async function resetSusTables(): Promise<void> {
  await clearTables(susSnooze, susResponse, planReview, feedback, progressRecord);
  await resetPlanTables();
}

type Status = (typeof exercisePlan.$inferInsert)['status'];

export async function insertPlan(userId: number, status: Status, startDate: string | null, endDate: string | null = null) {
  const surveyId = await seedSurvey(userId);
  const [created] = await db
    .insert(exercisePlan)
    .values({ userId, surveyId, status, startDate, endDate, ruleVersion: 1, promptVersion: 'plan-v1', createdAt: FIXED_NOW })
    .$returningId();
  return created!.id;
}

export async function insertItem(planId: number, exerciseId: number, week: number, day: number) {
  const [row] = await db
    .insert(planExercise)
    .values({ planId, exerciseId, week, day, exerciseVersion: 1, sets: 2, reps: 10, durationSeconds: 60 })
    .$returningId();
  return row!.id;
}

export async function markDone(planId: number, planExerciseId: number) {
  await db.insert(progressRecord).values({ planId, planExerciseId, recordedAt: FIXED_NOW, done: true });
  await db.insert(feedback).values({ planId, planExerciseId, recordedAt: FIXED_NOW, pain: 1, difficulty: 1 });
}
