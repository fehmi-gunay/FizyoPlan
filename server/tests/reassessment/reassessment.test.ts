import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import type { Express } from 'express';
import { clinicalRule } from '../../src/db/schema/clinical-rule.js';
import { exerciseVersion } from '../../src/db/schema/exercise.js';
import { feedback, progressRecord } from '../../src/db/schema/exercise-day.js';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { createExerciseDayRouter } from '../../src/exercise-day/router.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import {
  getMyPlanResponse,
  getPastPlanResponse,
  getReassessmentStatusResponse,
  startReassessmentResponse,
} from '../../src/reassessment/contract.js';
import { createReassessmentRouter } from '../../src/reassessment/router.js';
import { buildTestApp } from '../helpers/test-app.js';
import { closeTestDb, db } from '../helpers/test-db.js';
import { FIXED_NOW, resetPlanTables, seedClinicalData, seedExercise, seedSurvey, signUp } from '../plan/helpers.js';

// K-14 (suspended -> under_review -> result in one transaction, rollback on failure), K-15 (completion paths),
// K-2 (own plans only), PL-5 / PL-6 shapes. Plan: starts 2027-03-10, ends 2027-04-06; FIXED_NOW is 2027-03-15 (plan day 6).

beforeEach(resetPlanTables);
afterAll(async () => {
  await resetPlanTables();
  await closeTestDb();
});

function appAt(now: Date = FIXED_NOW, beforeCommit?: () => Promise<void>) {
  return buildTestApp({
    routes: (app: Express) => {
      mountRouter(app, '/api/exercise-day', createExerciseDayRouter({ now: () => now }));
      mountRouter(app, '/api/reassessment', createReassessmentRouter({ now: () => now, ...(beforeCommit ? { beforeCommit } : {}) }));
    },
  });
}

type Status = (typeof exercisePlan.$inferInsert)['status'];
interface Slot {
  exerciseId: number;
  week: number;
  day: number;
  sets?: number;
  reps?: number;
  durationSeconds?: number | null;
}

async function insertPlan(userId: number, slots: Slot[], status: Status, dates: { startDate: string; endDate: string } | null = { startDate: '2027-03-10', endDate: '2027-04-06' }) {
  const surveyId = await seedSurvey(userId, { createdAt: new Date('2027-03-01T10:00:00Z') });
  const [created] = await db
    .insert(exercisePlan)
    .values({ userId, surveyId, status, startDate: dates?.startDate ?? null, endDate: dates?.endDate ?? null, ruleVersion: 1, promptVersion: 'plan-v1', createdAt: FIXED_NOW })
    .$returningId();
  const ids: number[] = [];
  for (const slot of slots) {
    const [row] = await db
      .insert(planExercise)
      .values({ planId: created!.id, exerciseId: slot.exerciseId, week: slot.week, day: slot.day, exerciseVersion: 1, sets: slot.sets ?? 2, reps: slot.reps ?? 10, durationSeconds: slot.durationSeconds ?? null })
      .$returningId();
    ids.push(row!.id);
  }
  return { planId: created!.id, ids };
}

const complete = (agent: ReturnType<typeof appAt>['agent'], cookie: string, id: number, body: { pain: number; difficulty: number }) =>
  agent.post(`/api/exercise-day/${id}/complete`).set('Cookie', cookie).send(body);

/** An active plan whose first exercise is marked with pain 8, so the real marking API suspends it (K-13). */
async function suspendedPlan(userId: number, cookie: string, slots: Slot[]) {
  const made = await insertPlan(userId, slots, 'active');
  const res = await complete(appAt().agent, cookie, made.ids[0]!, { pain: 8, difficulty: 3 });
  expect(res.status).toBe(201);
  expect(await planStatus(made.planId)).toBe('suspended');
  return made;
}

/** The survey the user saves after the suspension (a minute after FIXED_NOW). */
const updatedSurvey = (userId: number, overrides: Parameters<typeof seedSurvey>[1] = {}) =>
  seedSurvey(userId, { createdAt: new Date(FIXED_NOW.getTime() + 60_000), ...overrides });

async function planStatus(planId: number): Promise<string> {
  const [row] = await db.select({ status: exercisePlan.status }).from(exercisePlan).where(eq(exercisePlan.id, planId));
  return row!.status;
}
const rowsOf = (planId: number) => db.select().from(planExercise).where(eq(planExercise.planId, planId)).orderBy(planExercise.id);

const start = (agent: ReturnType<typeof appAt>['agent'], cookie: string, body: object = {}) =>
  agent.post('/api/reassessment/start').set('Cookie', cookie).send(body);
const get = (agent: ReturnType<typeof appAt>['agent'], cookie: string, path: string) =>
  agent.get(`/api/reassessment${path}`).set('Cookie', cookie);

interface Json {
  code: string;
  outcome: string;
  plan: { id: number; status: string } | null;
  changes: { planExerciseId: number; action: string; mode: string; remainingDays: number; before: object; after: object | null }[];
  reasons: unknown[];
  canReassess: boolean;
  surveyUpdatedAt: string | null;
  suspension: { planExerciseId: number } | null;
  pastPlans: { id: number; status: string; doneCount: number; totalCount: number }[];
}
const json = (res: { body: unknown }) => res.body as Json;

describe('POST /start: K-14 preconditions', () => {
  it('refuses when the plan is not suspended, or no survey was saved after the suspension; nothing changes', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { agent } = appAt();
    expect(json(await start(agent, u.cookie)).code).toBe('ERR_INVALID_STATE'); // no plan at all
    const active = await insertPlan(u.id, [{ exerciseId: ex, week: 1, day: 5 }], 'active');
    expect((await start(agent, u.cookie)).status).toBe(409); // active
    await db.update(exercisePlan).set({ status: 'terminated' }).where(eq(exercisePlan.id, active.planId));

    const made = await suspendedPlan(u.id, u.cookie, [{ exerciseId: ex, week: 1, day: 6 }, { exerciseId: ex, week: 1, day: 7 }]);
    const res = await start(agent, u.cookie); // the only survey is older than the suspension
    expect(res.status).toBe(409);
    expect(json(res).code).toBe('ERR_INVALID_STATE');
    expect(await planStatus(made.planId)).toBe('suspended');
    const status = await get(agent, u.cookie, '/status');
    expect(getReassessmentStatusResponse.parse(status.body)).toMatchObject({ canReassess: false, surveyUpdatedAt: null });
  });

  it('an under_review plan cannot be started again', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const made = await suspendedPlan(u.id, u.cookie, [{ exerciseId: ex, week: 1, day: 6 }]);
    await updatedSurvey(u.id);
    await db.update(exercisePlan).set({ status: 'under_review' }).where(eq(exercisePlan.id, made.planId));
    expect((await start(appAt().agent, u.cookie)).status).toBe(409);
    const status = getReassessmentStatusResponse.parse((await get(appAt().agent, u.cookie, '/status')).body);
    expect(status).toMatchObject({ plan: { status: 'under_review' }, canReassess: false });
    expect(status.suspension).not.toBeNull();
  });
});

describe('POST /start: K-14 outcomes', () => {
  it('resumed: the suspending exercise is reduced for its remaining days, others stay, versions are kept', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise({ name: 'Köprü' });
    const b = await seedExercise({ name: 'Yürüyüş', measure: 'duration' });
    const made = await suspendedPlan(u.id, u.cookie, [
      { exerciseId: a, week: 1, day: 6 }, // marked, suspended the plan
      { exerciseId: a, week: 1, day: 7 },
      { exerciseId: a, week: 2, day: 1 },
      { exerciseId: b, week: 1, day: 7 },
    ]);
    await updatedSurvey(u.id);
    const { agent } = appAt();
    const status = getReassessmentStatusResponse.parse((await get(agent, u.cookie, '/status')).body);
    expect(status).toMatchObject({ plan: { id: made.planId, status: 'suspended' }, canReassess: true });
    expect(status.suspension).toMatchObject({ planExerciseId: made.ids[0], exerciseName: 'Köprü', reasons: [{ measure: 'pain', value: 8, threshold: 7 }] });

    const res = await start(agent, u.cookie, { userId: 9999, planId: 9999, status: 'completed' });
    expect(res.status).toBe(200);
    const body = startReassessmentResponse.parse(res.body);
    expect(body).toMatchObject({ outcome: 'resumed', plan: { id: made.planId, status: 'active' }, reasons: [] });
    expect(body.changes).toEqual([
      { planExerciseId: made.ids[1], exerciseName: 'Köprü', mode: 'reps', action: 'reduced', before: { sets: 2, reps: 10, durationSeconds: null }, after: { sets: 1, reps: 5, durationSeconds: null }, remainingDays: 2 },
    ]);
    const rows = await rowsOf(made.planId);
    expect(rows.map((r) => [r.sets, r.reps, r.durationSeconds])).toEqual([[2, 10, null], [1, 5, null], [1, 5, null], [2, 10, null]]); // the done row keeps its dose
    expect(rows.every((r) => r.exerciseVersion === 1)).toBe(true);
    expect(await planStatus(made.planId)).toBe('active');
  });

  it('an exercise already at the minimum is removed; nothing left -> terminated_no_exercises', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise({ name: 'Köprü' });
    const min = { sets: 1, reps: 5, durationSeconds: null };
    const made = await suspendedPlan(u.id, u.cookie, [
      { exerciseId: a, week: 1, day: 6, ...min },
      { exerciseId: a, week: 1, day: 7, ...min },
    ]);
    await updatedSurvey(u.id);
    const res = await start(appAt().agent, u.cookie);
    const body = startReassessmentResponse.parse(res.body);
    expect(body.outcome).toBe('terminated_no_exercises');
    expect(body.plan.status).toBe('terminated');
    expect(body.changes).toEqual([
      { planExerciseId: made.ids[1], exerciseName: 'Köprü', mode: 'reps', action: 'removed', before: min, after: null, remainingDays: 1 },
    ]);
    expect(await planStatus(made.planId)).toBe('terminated');
    expect((await rowsOf(made.planId)).map((r) => r.id)).toEqual([made.ids[0]]);
  });

  it('K-15: every remaining unlocked exercise already done -> resumed and the plan is completed right away', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const made = await suspendedPlan(u.id, u.cookie, [{ exerciseId: a, week: 1, day: 6 }]);
    await updatedSurvey(u.id);
    const body = startReassessmentResponse.parse((await start(appAt().agent, u.cookie)).body);
    expect(body).toMatchObject({ outcome: 'resumed', plan: { status: 'completed' }, changes: [] });
    expect(await planStatus(made.planId)).toBe('completed');
  });

  it('risky: a red flag on the new survey ends the plan with the referral reasons; rows stay as they were', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const made = await suspendedPlan(u.id, u.cookie, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: a, week: 1, day: 7 }]);
    await updatedSurvey(u.id, { redFlags: ['night_pain'], recentSurgery: true });
    const body = startReassessmentResponse.parse((await start(appAt().agent, u.cookie)).body);
    expect(body.outcome).toBe('terminated_risky');
    expect(body.plan.status).toBe('terminated');
    expect(body.changes).toEqual([]);
    expect(body.reasons).toEqual([{ kind: 'red_flag', key: 'night_pain', label: 'Geceleri geçmeyen ağrı' }, { kind: 'recent_surgery' }]);
    expect(await planStatus(made.planId)).toBe('terminated');
    expect((await rowsOf(made.planId)).map((r) => r.reps)).toEqual([10, 10]);
  });

  it('a selected red flag without a rule -> terminated_unassessable (an outcome, not an error)', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const made = await suspendedPlan(u.id, u.cookie, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: a, week: 1, day: 7 }]);
    await updatedSurvey(u.id, { redFlags: ['unknown_symptom'] });
    const res = await start(appAt().agent, u.cookie);
    expect(res.status).toBe(200);
    const body = startReassessmentResponse.parse(res.body);
    expect(body).toMatchObject({ outcome: 'terminated_unassessable', plan: { status: 'terminated' }, changes: [], reasons: [] });
    expect(await planStatus(made.planId)).toBe('terminated');
  });
});

describe('POST /start: concurrency', () => {
  it('two presses at once: one 200, one 409, the plan is reassessed once', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const made = await suspendedPlan(u.id, u.cookie, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: a, week: 1, day: 7 }, { exerciseId: a, week: 2, day: 1 }]);
    await updatedSurvey(u.id);
    const { agent } = appAt();
    const results = await Promise.all([start(agent, u.cookie), start(agent, u.cookie)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(json(results.find((r) => r.status === 409)!).code).toBe('ERR_INVALID_STATE');
    expect(await planStatus(made.planId)).toBe('active');
    expect((await rowsOf(made.planId)).map((r) => r.reps)).toEqual([10, 5, 5]);
  });
});

describe('POST /start: K-14 failure rolls back (one transaction)', () => {
  it('an unreadable threshold rule -> ERR_RULE_NOT_FOUND 500 and the plan stays suspended', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const made = await suspendedPlan(u.id, u.cookie, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: a, week: 1, day: 7 }]);
    await updatedSurvey(u.id);
    await db.delete(clinicalRule).where(eq(clinicalRule.type, 'threshold'));
    const res = await start(appAt().agent, u.cookie);
    expect(res.status).toBe(500);
    expect(json(res).code).toBe('ERR_RULE_NOT_FOUND');
    expect(await planStatus(made.planId)).toBe('suspended');
    expect((await rowsOf(made.planId)).map((r) => r.reps)).toEqual([10, 10]);
  });

  it('red-flag rules that cannot be read at all -> ERR_RULE_NOT_FOUND, not unassessable', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const made = await suspendedPlan(u.id, u.cookie, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: a, week: 1, day: 7 }]);
    await updatedSurvey(u.id, { redFlags: ['night_pain'] });
    await db.delete(clinicalRule).where(eq(clinicalRule.type, 'red_flag'));
    const res = await start(appAt().agent, u.cookie);
    expect(json(res).code).toBe('ERR_RULE_NOT_FOUND');
    expect(await planStatus(made.planId)).toBe('suspended');
  });

  it('an exercise version that cannot be read -> ERR_DB_CONNECTION and the plan stays suspended', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const made = await suspendedPlan(u.id, u.cookie, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: a, week: 1, day: 7 }]);
    await updatedSurvey(u.id);
    await db.update(planExercise).set({ exerciseVersion: 7 }).where(eq(planExercise.id, made.ids[1]!));
    const res = await start(appAt().agent, u.cookie);
    expect(res.status).toBe(503);
    expect(json(res).code).toBe('ERR_DB_CONNECTION');
    expect(await planStatus(made.planId)).toBe('suspended');
  });

  it('a crash after the rows were written (before commit) undoes the status change and the adjustments', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const made = await suspendedPlan(u.id, u.cookie, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: a, week: 1, day: 7 }]);
    await updatedSurvey(u.id);
    const crash = appAt(FIXED_NOW, () => Promise.reject(new Error('boom')));
    const res = await start(crash.agent, u.cookie);
    expect(res.status).toBe(503);
    expect(await planStatus(made.planId)).toBe('suspended');
    expect((await rowsOf(made.planId)).map((r) => r.reps)).toEqual([10, 10]);
    // and a retry on the healthy app works
    expect(json(await start(appAt().agent, u.cookie)).outcome).toBe('resumed');
  });
});

describe('K-2: own plans only, role user', () => {
  it('start works on the session user own plan only; body keys are ignored; other roles and no session are refused', async () => {
    await seedClinicalData();
    const u = await signUp();
    const other = await signUp();
    const a = await seedExercise();
    const mine = await suspendedPlan(u.id, u.cookie, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: a, week: 1, day: 7 }]);
    const theirs = await suspendedPlan(other.id, other.cookie, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: a, week: 1, day: 7 }]);
    await updatedSurvey(u.id);
    const { agent } = appAt();
    expect((await start(agent, u.cookie, { planId: theirs.planId, userId: other.id })).status).toBe(200);
    expect(await planStatus(mine.planId)).toBe('active');
    expect(await planStatus(theirs.planId)).toBe('suspended');
    expect((await rowsOf(theirs.planId)).map((r) => r.reps)).toEqual([10, 10]);
    expect((await agent.post('/api/reassessment/start').send({})).status).toBe(401);
    const expert = await signUp('expert');
    expect((await start(agent, expert.cookie)).status).toBe(403);
    expect((await get(agent, expert.cookie, '/my-plan')).status).toBe(403);
    expect((await get(agent, expert.cookie, '/status')).status).toBe(403);
  });
});

describe('GET /my-plan and /plans/:planId', () => {
  it('shows the open plan with week summaries and counts (locked left out), and finished plans newest first', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const locked = await seedExercise({ approvalRemoved: true });
    const open = await insertPlan(u.id, [
      { exerciseId: a, week: 1, day: 5 },
      { exerciseId: a, week: 1, day: 6 },
      { exerciseId: locked, week: 1, day: 6 },
      { exerciseId: a, week: 3, day: 1 },
    ], 'active');
    expect((await complete(appAt().agent, u.cookie, open.ids[0]!, { pain: 1, difficulty: 1 })).status).toBe(201);
    // earlier plans: completed, terminated after it started, and a rejected one that never started
    await db.update(exercisePlan).set({ status: 'terminated', startDate: '2027-01-04', endDate: '2027-01-31' }).where(eq(exercisePlan.id, open.planId));
    const done = await insertPlan(u.id, [{ exerciseId: a, week: 1, day: 1 }], 'completed', { startDate: '2027-02-01', endDate: '2027-02-28' });
    const rejected = await insertPlan(u.id, [{ exerciseId: a, week: 1, day: 1 }], 'terminated', null);
    const current = await insertPlan(u.id, [
      { exerciseId: a, week: 1, day: 5 },
      { exerciseId: a, week: 1, day: 6 },
      { exerciseId: locked, week: 1, day: 6 },
      { exerciseId: a, week: 3, day: 1 },
    ], 'active');
    expect((await complete(appAt().agent, u.cookie, current.ids[0]!, { pain: 1, difficulty: 1 })).status).toBe(201);

    const res = await get(appAt().agent, u.cookie, '/my-plan');
    expect(res.status).toBe(200);
    const body = getMyPlanResponse.parse(res.body);
    expect(body).toMatchObject({ hasSurvey: true, today: '2027-03-15', plan: { id: current.planId, status: 'active', currentWeek: 1, currentWeekDay: 6, doneCount: 1, totalCount: 3, percent: 33 } });
    expect(body.plan!.weekSummaries.map((w) => [w.doneCount, w.totalCount])).toEqual([[1, 2], [0, 0], [0, 1], [0, 0]]);
    expect(body.pastPlans.map((p) => p.id)).toEqual([done.planId, open.planId]);
    expect(body.pastPlans.map((p) => p.id)).not.toContain(rejected.planId);
    expect(body.pastPlans[1]).toMatchObject({ status: 'terminated', doneCount: 1, totalCount: 3 });
    expect(body.pastPlans[0]).toMatchObject({ status: 'completed', doneCount: 0, totalCount: 1 });
  });

  it('no survey and no plan -> the empty shape', async () => {
    const u = await signUp();
    const body = getMyPlanResponse.parse((await get(appAt().agent, u.cookie, '/my-plan')).body);
    expect(body).toEqual({ hasSurvey: false, today: '2027-03-15', plan: null, pastPlans: [] });
  });

  it('a past plan is read-only: parses with the contract; an open plan is 409, another user plan and unknown ids 403', async () => {
    const u = await signUp();
    const other = await signUp();
    const a = await seedExercise();
    const past = await insertPlan(u.id, [{ exerciseId: a, week: 1, day: 1 }], 'completed', { startDate: '2027-01-04', endDate: '2027-01-31' });
    const open = await insertPlan(u.id, [{ exerciseId: a, week: 1, day: 1 }], 'active');
    const never = await insertPlan(u.id, [{ exerciseId: a, week: 1, day: 1 }], 'terminated', null);
    const { agent } = appAt();
    const ok = await get(agent, u.cookie, `/plans/${past.planId}`);
    expect(ok.status).toBe(200);
    const body = getPastPlanResponse.parse(ok.body);
    expect(body.plan).toMatchObject({ id: past.planId, status: 'completed', currentWeek: null, currentWeekDay: null });
    expect(json(await get(agent, u.cookie, `/plans/${open.planId}`)).code).toBe('ERR_INVALID_STATE');
    expect(json(await get(agent, u.cookie, `/plans/${never.planId}`)).code).toBe('ERR_INVALID_STATE');
    expect((await get(agent, other.cookie, `/plans/${past.planId}`)).status).toBe(403);
    expect((await get(agent, u.cookie, '/plans/999999')).status).toBe(403);
    expect((await get(agent, u.cookie, '/plans/abc')).status).toBe(400);
  });
});

describe('K-15 completion when the plan is opened', () => {
  it('my-plan and status close an active plan whose end date has passed; it moves to the past plans', async () => {
    const u = await signUp();
    const a = await seedExercise();
    const made = await insertPlan(u.id, [{ exerciseId: a, week: 1, day: 1 }], 'active');
    const late = appAt(new Date('2027-04-07T10:00:00Z')); // one day after the end date
    const body = getMyPlanResponse.parse((await get(late.agent, u.cookie, '/my-plan')).body);
    expect(body.plan).toBeNull();
    expect(body.pastPlans).toMatchObject([{ id: made.planId, status: 'completed', doneCount: 0, totalCount: 1 }]);
    expect(await planStatus(made.planId)).toBe('completed');
  });

  it('the end day itself does not complete the plan; status then answers no open plan only after completion', async () => {
    const u = await signUp();
    const a = await seedExercise();
    const made = await insertPlan(u.id, [{ exerciseId: a, week: 1, day: 1 }], 'active');
    const lastDay = appAt(new Date('2027-04-06T10:00:00Z'));
    expect(getMyPlanResponse.parse((await get(lastDay.agent, u.cookie, '/my-plan')).body).plan?.status).toBe('active');
    expect(await planStatus(made.planId)).toBe('active');
    const status = getReassessmentStatusResponse.parse((await get(lastDay.agent, u.cookie, '/status')).body);
    expect(status).toEqual({ plan: { id: made.planId, status: 'active', startDate: '2027-03-10', endDate: '2027-04-06' }, suspension: null, surveyUpdatedAt: null, canReassess: false });
    const after = appAt(new Date('2027-04-07T10:00:00Z'));
    expect(getReassessmentStatusResponse.parse((await get(after.agent, u.cookie, '/status')).body)).toEqual({ plan: null, suspension: null, surveyUpdatedAt: null, canReassess: false });
    expect(await planStatus(made.planId)).toBe('completed');
  });

  it('every unlocked exercise done completes the plan when it is opened (locked ones do not count)', async () => {
    const u = await signUp();
    const a = await seedExercise();
    const locked = await seedExercise({ approvalRemoved: true });
    const made = await insertPlan(u.id, [{ exerciseId: a, week: 1, day: 5 }, { exerciseId: locked, week: 1, day: 5 }], 'active');
    // done mark written directly: the plan was not completed by the marking path (e.g. an exercise was unlocked later)
    const [pr] = await db.insert(progressRecord).values({ planId: made.planId, planExerciseId: made.ids[0]!, recordedAt: FIXED_NOW, done: true }).$returningId();
    expect(pr).toBeDefined();
    await db.insert(feedback).values({ planId: made.planId, planExerciseId: made.ids[0]!, recordedAt: FIXED_NOW, pain: 1, difficulty: 1 });
    const body = getMyPlanResponse.parse((await get(appAt().agent, u.cookie, '/my-plan')).body);
    expect(body.plan).toBeNull();
    expect(body.pastPlans[0]).toMatchObject({ status: 'completed', doneCount: 1, totalCount: 1 });
  });
});

describe('suspension data', () => {
  it('versions are untouched by a reduction (K-16): the exercise library rows are not changed', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    await suspendedPlan(u.id, u.cookie, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: a, week: 1, day: 7 }]);
    await updatedSurvey(u.id);
    const before = await db.select().from(exerciseVersion);
    await start(appAt().agent, u.cookie);
    expect(await db.select().from(exerciseVersion)).toEqual(before);
  });

  it('a second reassessment ignores feedback older than the previous suspension', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise({ name: 'Köprü' });
    const b = await seedExercise({ name: 'Yürüyüş' });
    // first: mark b with pain 8 -> suspends; reassess reduces b
    const made = await suspendedPlan(u.id, u.cookie, [
      { exerciseId: b, week: 1, day: 5 },
      { exerciseId: a, week: 1, day: 6 },
      { exerciseId: b, week: 1, day: 7 },
      { exerciseId: a, week: 2, day: 1 },
    ]);
    await updatedSurvey(u.id);
    expect(json(await start(appAt().agent, u.cookie)).outcome).toBe('resumed');
    // later: mark a with pain 8 at a later time -> second suspension; b (old feedback pain 8) must not be touched again
    const later = new Date(FIXED_NOW.getTime() + 3_600_000);
    const res = await complete(appAt(later).agent, u.cookie, made.ids[1]!, { pain: 8, difficulty: 2 });
    expect(res.status).toBe(201);
    expect(await planStatus(made.planId)).toBe('suspended');
    await seedSurvey(u.id, { createdAt: new Date(later.getTime() + 60_000) });
    const body = startReassessmentResponse.parse((await start(appAt(later).agent, u.cookie)).body);
    expect(body.changes.map((c) => c.exerciseName)).toEqual(['Köprü']);
    const rows = await rowsOf(made.planId);
    // b's day-7 row was reduced by the first reassessment and stays so (not removed by its old feedback)
    expect(rows.find((r) => r.id === made.ids[2])).toMatchObject({ sets: 1, reps: 5, durationSeconds: null });
  });
});
