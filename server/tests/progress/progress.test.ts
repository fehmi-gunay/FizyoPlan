import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import type { Express } from 'express';
import { feedback, progressRecord } from '../../src/db/schema/exercise-day.js';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { examples, getProgressResponse } from '../../src/progress/contract.js';
import { createProgressRouter } from '../../src/progress/router.js';
import { buildTestApp } from '../helpers/test-app.js';
import { closeTestDb, db } from '../helpers/test-db.js';
import { FIXED_NOW, resetPlanTables, seedClinicalData, seedExercise, seedSurvey, signUp } from '../plan/helpers.js';

// GET /api/progress: state selection (latest started plan, pending, none), K-15 first, thresholds, K-17, K-2.
// FIXED_NOW is 2027-03-15 10:00Z = Istanbul 2027-03-15.

beforeEach(resetPlanTables);
afterAll(async () => {
  await resetPlanTables();
  await closeTestDb();
});

function appAt(now: Date = FIXED_NOW) {
  return buildTestApp({ routes: (app: Express) => mountRouter(app, '/api/progress', createProgressRouter({ now: () => now })) });
}
type Status = (typeof exercisePlan.$inferInsert)['status'];
type Body = Record<string, unknown> & { state: string };

async function makePlan(userId: number, surveyId: number, status: Status, startDate: string | null, slots: { exerciseId: number; week: number; day: number }[] = []) {
  const [created] = await db
    .insert(exercisePlan)
    .values({ userId, surveyId, status, startDate, endDate: startDate ? endOf(startDate) : null, ruleVersion: 1, promptVersion: 'plan-v1', createdAt: FIXED_NOW })
    .$returningId();
  const ids: number[] = [];
  for (const slot of slots) {
    const [row] = await db.insert(planExercise).values({ planId: created!.id, ...slot, exerciseVersion: 1, sets: 2, reps: 10, durationSeconds: 60 }).$returningId();
    ids.push(row!.id);
  }
  return { planId: created!.id, ids };
}

function endOf(start: string): string {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 27);
  return d.toISOString().slice(0, 10);
}

async function markDone(planId: number, planExerciseId: number, pain: number, difficulty: number) {
  await db.insert(progressRecord).values({ planId, planExerciseId, recordedAt: FIXED_NOW, done: true });
  await db.insert(feedback).values({ planId, planExerciseId, recordedAt: FIXED_NOW, pain, difficulty });
}

async function get(agent: ReturnType<typeof appAt>['agent'], cookie?: string) {
  const req = agent.get('/api/progress');
  const res = await (cookie ? req.set('Cookie', cookie) : req);
  return { status: res.status, body: res.body as Body };
}

describe('GET /api/progress states', () => {
  it('no survey, no plan -> no_plan, hasSurvey false; with a survey -> true', async () => {
    const u = await signUp();
    const { agent } = appAt();
    expect((await get(agent, u.cookie)).body).toEqual({ state: 'no_plan', hasSurvey: false });
    await seedSurvey(u.id);
    const res = await get(agent, u.cookie);
    expect(res.body).toEqual({ state: 'no_plan', hasSurvey: true });
    expect(Object.keys(res.body).sort()).toEqual(Object.keys(examples.getProgressNoPlan).sort());
  });

  it('a rejected plan (never started) -> no_plan', async () => {
    const u = await signUp();
    await makePlan(u.id, await seedSurvey(u.id), 'terminated', null);
    expect((await get(appAt().agent, u.cookie)).body).toEqual({ state: 'no_plan', hasSurvey: true });
  });

  it('a plan waiting for approval and nothing started -> pending_approval', async () => {
    const u = await signUp();
    const { planId } = await makePlan(u.id, await seedSurvey(u.id), 'pending_approval', null);
    expect((await get(appAt().agent, u.cookie)).body).toEqual({ state: 'pending_approval', planId });
  });

  it('the open plan comes first (K-9): a plan waiting for approval wins over an older finished plan', async () => {
    const u = await signUp();
    const surveyId = await seedSurvey(u.id);
    await makePlan(u.id, surveyId, 'completed', '2027-02-01');
    const pending = await makePlan(u.id, surveyId, 'pending_approval', null);
    const res = await get(appAt().agent, u.cookie);
    expect(res.body).toEqual({ state: 'pending_approval', planId: pending.planId });
  });

  it('an open started plan is shown; with none open the latest started plan, a rejected one skipped', async () => {
    const u = await signUp();
    const surveyId = await seedSurvey(u.id);
    await makePlan(u.id, surveyId, 'terminated', '2027-01-04');
    const finished = await makePlan(u.id, surveyId, 'completed', '2027-02-01');
    await makePlan(u.id, surveyId, 'terminated', null); // rejected, never started
    const res = await get(appAt().agent, u.cookie);
    expect(res.body.plan).toMatchObject({ id: finished.planId, status: 'completed', currentWeek: null });
  });

  it('a suspended plan is shown with the day that suspended it in the series', async () => {
    const u = await signUp();
    await seedClinicalData();
    const a = await seedExercise();
    const { planId, ids } = await makePlan(u.id, await seedSurvey(u.id), 'suspended', '2027-03-10', [{ exerciseId: a, week: 1, day: 3 }]);
    await db.insert(progressRecord).values({ planId, planExerciseId: ids[0]!, recordedAt: FIXED_NOW, done: true, suspendedPlan: true, suspendPainThreshold: 7, suspendDifficultyThreshold: 9 });
    await db.insert(feedback).values({ planId, planExerciseId: ids[0]!, recordedAt: FIXED_NOW, pain: 8, difficulty: 4 });
    const res = await get(appAt().agent, u.cookie);
    expect(res.body.plan).toMatchObject({ id: planId, status: 'suspended' });
    expect(res.body.series).toEqual([{ date: '2027-03-12', pain: 8, difficulty: 4 }]);
  });
});

describe('GET /api/progress numbers', () => {
  it('counts done, planned until today, weeks, series and thresholds; locked left out', async () => {
    const u = await signUp();
    await seedClinicalData();
    const a = await seedExercise();
    const b = await seedExercise();
    const locked = await seedExercise({ approvalRemoved: true });
    // plan starts 2027-03-10: today (03-15) is week 1, day 6
    const { planId, ids } = await makePlan(u.id, await seedSurvey(u.id), 'active', '2027-03-10', [
      { exerciseId: a, week: 1, day: 1 },
      { exerciseId: b, week: 1, day: 1 },
      { exerciseId: a, week: 1, day: 6 },
      { exerciseId: locked, week: 1, day: 6 },
      { exerciseId: a, week: 2, day: 1 },
    ]);
    await markDone(planId, ids[0]!, 4, 5);
    await markDone(planId, ids[1]!, 3, 5);
    await markDone(planId, ids[2]!, 2, 3);
    const res = await get(appAt().agent, u.cookie);
    expect(res.status).toBe(200);
    expect(getProgressResponse.parse(res.body)).toBeTruthy();
    expect(res.body).toMatchObject({
      state: 'plan',
      today: '2027-03-15',
      plan: { id: planId, status: 'active', startDate: '2027-03-10', endDate: '2027-04-06', currentWeek: 1, currentWeekDay: 6 },
      summary: { percent: 75, doneCount: 3, totalCount: 4, plannedUntilTodayCount: 3, exerciseDayCount: 2 },
      series: [
        { date: '2027-03-10', pain: 3.5, difficulty: 5 },
        { date: '2027-03-15', pain: 2, difficulty: 3 },
      ],
      thresholds: { pain: 7, difficulty: 9 },
    });
    expect((res.body.weeks as { state: string }[]).map((w) => w.state)).toEqual(['current', 'upcoming', 'upcoming', 'upcoming']);
    expect(Object.keys(res.body).sort()).toEqual(Object.keys(examples.getProgress).sort());
  });

  it('thresholds are null when no threshold rule exists; empty series without marks', async () => {
    const u = await signUp();
    const a = await seedExercise();
    await makePlan(u.id, await seedSurvey(u.id), 'active', '2027-03-10', [{ exerciseId: a, week: 1, day: 1 }]);
    const res = await get(appAt().agent, u.cookie);
    expect(res.body).toMatchObject({ series: [], thresholds: null });
  });

  it('K-15 runs first: an active plan past its end date is shown as completed with every item planned', async () => {
    const u = await signUp();
    const a = await seedExercise();
    const { planId } = await makePlan(u.id, await seedSurvey(u.id), 'active', '2027-02-01', [{ exerciseId: a, week: 4, day: 7 }]);
    const res = await get(appAt().agent, u.cookie);
    expect(res.body.plan).toMatchObject({ status: 'completed', currentWeek: null, currentWeekDay: null });
    expect(res.body.summary).toMatchObject({ plannedUntilTodayCount: 1, doneCount: 0 });
    const [row] = await db.select().from(exercisePlan).where(eq(exercisePlan.id, planId));
    expect(row!.status).toBe('completed');
  });
});

describe('GET /api/progress access', () => {
  it('needs a session and the role user', async () => {
    const { agent } = appAt();
    expect((await get(agent)).status).toBe(401);
    const expert = await signUp('expert');
    const res = await get(agent, expert.cookie);
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ code: 'ERR_FORBIDDEN' });
  });

  it('K-2: shows only the signed-in user data, whatever the request carries', async () => {
    const owner = await signUp();
    const other = await signUp();
    const a = await seedExercise();
    const { planId, ids } = await makePlan(owner.id, await seedSurvey(owner.id), 'active', '2027-03-10', [{ exerciseId: a, week: 1, day: 1 }]);
    await markDone(planId, ids[0]!, 9, 9);
    const { agent } = appAt();
    const mine = await agent.get(`/api/progress?userId=${owner.id}`).set('Cookie', other.cookie);
    expect(mine.body).toEqual({ state: 'no_plan', hasSurvey: false });
    const own = await get(agent, owner.cookie);
    expect((own.body.summary as { doneCount: number }).doneCount).toBe(1);
  });
});

