import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { readExerciseDetail } from '../../src/clinical-data/exercises.js';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { closeTestDb, db } from '../helpers/test-db.js';
import { FIXED_NOW, insertVersion, resetPlanTables, seedExercise, seedSurvey, signUp } from './helpers.js';

// Panel exercise detail: plans using an exercise, per version, only active / suspended / under_review (K-16, K-17).

beforeEach(resetPlanTables);
afterAll(async () => {
  await resetPlanTables();
  await closeTestDb();
});

async function planWith(userId: number, surveyId: number, status: (typeof exercisePlan.$inferInsert)['status'], exerciseId: number, version: number) {
  const [plan] = await db
    .insert(exercisePlan)
    .values({ userId, surveyId, status, ruleVersion: 1, promptVersion: 'plan-v1', createdAt: FIXED_NOW })
    .$returningId();
  // two rows of the same plan count as one plan
  for (const day of [1, 2]) {
    await db.insert(planExercise).values({ planId: plan!.id, exerciseId, exerciseVersion: version, week: 1, day, sets: 1, reps: 5, durationSeconds: 30 });
  }
}

describe('readExerciseDetail activePlans', () => {
  it('counts plans per version for the three running states only', async () => {
    const id = await seedExercise();
    await insertVersion(id, 2);
    const u = await signUp();
    const surveyId = await seedSurvey(u.id);
    await planWith(u.id, surveyId, 'active', id, 1);
    await planWith(u.id, surveyId, 'suspended', id, 1);
    await planWith(u.id, surveyId, 'under_review', id, 2);
    await planWith(u.id, surveyId, 'pending_approval', id, 2);
    await planWith(u.id, surveyId, 'completed', id, 2);
    await planWith(u.id, surveyId, 'terminated', id, 1);

    const detail = await readExerciseDetail(db, id);
    expect(detail!.activePlans).toEqual([
      { version: 1, count: 2 },
      { version: 2, count: 1 },
    ]);
  });

  it('is empty when no plan uses the exercise', async () => {
    const id = await seedExercise();
    expect((await readExerciseDetail(db, id))!.activePlans).toEqual([]);
  });
});
