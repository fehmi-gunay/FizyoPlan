import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import type { Express } from 'express';
import { createExerciseDayRouter } from '../../src/exercise-day/router.js';
import { completeExerciseResponse, getExerciseDayResponse } from '../../src/exercise-day/contract.js';
import { feedback, progressRecord } from '../../src/db/schema/exercise-day.js';
import { exercise } from '../../src/db/schema/exercise.js';
import { clinicalRule } from '../../src/db/schema/clinical-rule.js';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { createPanelReviewRouter } from '../../src/panel-review/router.js';
import { createTodayRouter } from '../../src/today/router.js';
import { buildTestApp } from '../helpers/test-app.js';
import { closeTestDb, db } from '../helpers/test-db.js';
import { FIXED_NOW, resetPlanTables, seedClinicalData, seedExercise, seedSurvey, signUp } from '../plan/helpers.js';

// K-12 (marking rules), K-13 (suspension in the same transaction), K-15 (all done), K-17 (locked), K-2 (own data only).
// Plan used here: starts 2027-03-10, ends 2027-04-06; FIXED_NOW is 2027-03-15 (Istanbul), plan day 6 = week 1, day 6.

beforeEach(resetPlanTables);
afterAll(async () => {
  await resetPlanTables();
  await closeTestDb();
});

function appAt(now: Date = FIXED_NOW) {
  return buildTestApp({
    routes: (app: Express) => {
      mountRouter(app, '/api/exercise-day', createExerciseDayRouter({ now: () => now }));
      mountRouter(app, '/api/today', createTodayRouter({ now: () => now }));
      mountRouter(app, '/api/panel/plans', createPanelReviewRouter({ now: () => now }));
    },
  });
}

type Status = (typeof exercisePlan.$inferInsert)['status'];

/** A plan with the given exercise slots; returns the plan id and the plan exercise ids in slot order. */
async function setup(
  userId: number,
  slots: { exerciseId: number; week: number; day: number }[],
  status: Status = 'active',
): Promise<{ planId: number; ids: number[] }> {
  const surveyId = await seedSurvey(userId);
  const [created] = await db
    .insert(exercisePlan)
    .values({ userId, surveyId, status, startDate: '2027-03-10', endDate: '2027-04-06', ruleVersion: 1, promptVersion: 'plan-v1', createdAt: FIXED_NOW })
    .$returningId();
  const ids: number[] = [];
  for (const slot of slots) {
    const [row] = await db
      .insert(planExercise)
      .values({ planId: created!.id, ...slot, exerciseVersion: 1, sets: 2, reps: 10, durationSeconds: 60 })
      .$returningId();
    ids.push(row!.id);
  }
  return { planId: created!.id, ids };
}

async function planStatus(planId: number): Promise<string> {
  const [row] = await db.select({ status: exercisePlan.status }).from(exercisePlan).where(eq(exercisePlan.id, planId));
  return row!.status;
}
async function savedRows(planExerciseId: number) {
  return {
    progress: await db.select().from(progressRecord).where(eq(progressRecord.planExerciseId, planExerciseId)),
    feedback: await db.select().from(feedback).where(eq(feedback.planExerciseId, planExerciseId)),
  };
}

interface Json {
  code: string;
  state: string;
  fields: Record<string, string>;
  plan: { id: number; status: string };
  feedback: { note: string | null };
  suspension: { reasons: unknown[] } & Record<string, unknown>;
}
/** The JSON answer as the shapes these tests read (supertest types a body as `any`). */
const json = (res: { body: unknown }) => res.body as Json;

const complete = (agent: ReturnType<typeof appAt>['agent'], cookie: string, id: number, body: unknown) =>
  agent.post(`/api/exercise-day/${id}/complete`).set('Cookie', cookie).send(body as object);

describe('GET /api/exercise-day/:id', () => {
  it('shows the exercise of today with thresholds and canMark', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise({ name: 'Köprü' });
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }]);
    const res = await appAt().agent.get(`/api/exercise-day/${ids[0]}`).set('Cookie', u.cookie);
    expect(res.status).toBe(200);
    const body = getExerciseDayResponse.parse(json(res)).planExercise;
    expect(body).toMatchObject({ week: 1, weekDay: 6, date: '2027-03-15', isToday: true, planEndDate: '2027-04-06', done: false, canMark: true, locked: false, thresholds: { pain: 7, difficulty: 9 } });
    expect(body.exercise.steps).toEqual(['s']);
  });

  it('locked: no video, no steps, no description, cannot be marked (K-17)', async () => {
    const u = await signUp();
    const ex = await seedExercise({ approvalRemoved: true });
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }]);
    const res = await appAt().agent.get(`/api/exercise-day/${ids[0]}`).set('Cookie', u.cookie);
    const body = getExerciseDayResponse.parse(json(res)).planExercise;
    expect(body).toMatchObject({ locked: true, canMark: false, thresholds: null });
    expect(body.exercise).toMatchObject({ description: null, steps: null, videoUrl: null });
  });

  it('refuses a future day and a plan that is not active; another user and an unknown id are 403 (K-2, K-12)', async () => {
    const u = await signUp();
    const other = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 7 }]);
    const { agent } = appAt();
    expect(json(await agent.get(`/api/exercise-day/${ids[0]}`).set('Cookie', u.cookie)).code).toBe('ERR_INVALID_STATE');
    expect((await agent.get(`/api/exercise-day/${ids[0]}`).set('Cookie', other.cookie)).status).toBe(403);
    expect((await agent.get('/api/exercise-day/999999').set('Cookie', u.cookie)).status).toBe(403);
    expect((await agent.get('/api/exercise-day/abc').set('Cookie', u.cookie)).status).toBe(400);
    expect((await agent.get(`/api/exercise-day/${ids[0]}`)).status).toBe(401);
    const exp = await signUp('expert');
    expect((await agent.get(`/api/exercise-day/${ids[0]}`).set('Cookie', exp.cookie)).status).toBe(403);
    const suspended = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }], 'suspended');
    expect(json(await agent.get(`/api/exercise-day/${suspended.ids[0]}`).set('Cookie', u.cookie)).code).toBe('ERR_INVALID_STATE');
  });
});

describe('POST complete: K-12 rules', () => {
  it('saves a progress record and a feedback row together; the user and the plan come from the server (K-2)', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids, planId } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }, { exerciseId: ex, week: 1, day: 5 }]);
    const res = await complete(appAt().agent, u.cookie, ids[0]!, { pain: 3, difficulty: 4, note: ' ağrı yok ', planId: 999, userId: 999, done: false, status: 'completed' });
    expect(res.status).toBe(201);
    const body = completeExerciseResponse.parse(json(res));
    expect(body).toMatchObject({ feedback: { planExerciseId: ids[0], pain: 3, difficulty: 4, note: 'ağrı yok', recordedAt: FIXED_NOW.toISOString() }, plan: { id: planId, status: 'active' }, suspension: null });
    const rows = await savedRows(ids[0]!);
    expect(rows.progress).toHaveLength(1);
    expect(rows.progress[0]).toMatchObject({ planId, done: true, suspendedPlan: false });
    expect(rows.feedback).toHaveLength(1);
    expect(rows.feedback[0]).toMatchObject({ planId, pain: 3, difficulty: 4 });
  });

  it('a past day is allowed until the end date; a future day is not; after the end date nothing can be marked', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 1 }, { exerciseId: ex, week: 1, day: 7 }, { exerciseId: ex, week: 4, day: 7 }]);
    const { agent } = appAt();
    expect((await complete(agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1 })).status).toBe(201);
    const future = await complete(agent, u.cookie, ids[1]!, { pain: 1, difficulty: 1 });
    expect(future.status).toBe(409);
    expect(json(future).code).toBe('ERR_INVALID_STATE');
    expect((await savedRows(ids[1]!)).feedback).toHaveLength(0);
    const late = appAt(new Date('2027-04-07T10:00:00Z')); // Istanbul 2027-04-07, one day after the end date
    expect(json(await complete(late.agent, u.cookie, ids[2]!, { pain: 1, difficulty: 1 })).code).toBe('ERR_INVALID_STATE');
  });

  it('K-10: the day boundary is Istanbul midnight, not UTC', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 7 }]); // 2027-03-16
    const before = await complete(appAt(new Date('2027-03-15T20:30:00Z')).agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1 });
    expect(before.status).toBe(409); // 23:30 in Istanbul: still the day before
    expect((await savedRows(ids[0]!)).feedback).toHaveLength(0);
    // 2027-03-15T21:30Z is 2027-03-16 00:30 in Istanbul: the day has come
    const res = await complete(appAt(new Date('2027-03-15T21:30:00Z')).agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1 });
    expect(res.status).toBe(201);
  });

  it('only once: a second mark is refused and the first is kept', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }, { exerciseId: ex, week: 1, day: 5 }]);
    const { agent } = appAt();
    expect((await complete(agent, u.cookie, ids[0]!, { pain: 1, difficulty: 2 })).status).toBe(201);
    const again = await complete(agent, u.cookie, ids[0]!, { pain: 5, difficulty: 5 });
    expect(again.status).toBe(409);
    expect(json(again).code).toBe('ERR_INVALID_STATE');
    const rows = await savedRows(ids[0]!);
    expect(rows.feedback).toHaveLength(1);
    expect(rows.feedback[0]).toMatchObject({ pain: 1, difficulty: 2 });
    expect(rows.progress).toHaveLength(1);
  });

  it('two concurrent marks of one exercise: one saved, the other 409 (K-12 only once)', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }, { exerciseId: ex, week: 1, day: 5 }]);
    const { agent } = appAt();
    const results = await Promise.all([1, 2, 3].map(() => complete(agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1 })));
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    for (const r of results.filter((x) => x.status === 409)) expect(json(r).code).toBe('ERR_INVALID_STATE');
    const rows = await savedRows(ids[0]!);
    expect(rows.progress).toHaveLength(1);
    expect(rows.feedback).toHaveLength(1);
  });

  it('only the owner, only role user, only an active plan', async () => {
    await seedClinicalData();
    const u = await signUp();
    const other = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }]);
    const { agent } = appAt();
    expect((await complete(agent, other.cookie, ids[0]!, { pain: 1, difficulty: 1 })).status).toBe(403);
    expect((await complete(agent, (await signUp('expert')).cookie, ids[0]!, { pain: 1, difficulty: 1 })).status).toBe(403);
    expect((await agent.post(`/api/exercise-day/${ids[0]}/complete`).send({ pain: 1, difficulty: 1 })).status).toBe(401);
    for (const status of ['pending_approval', 'suspended', 'under_review', 'completed', 'terminated'] as const) {
      const p = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }], status);
      const res = await complete(agent, u.cookie, p.ids[0]!, { pain: 1, difficulty: 1 });
      expect([status, res.status, json(res).code]).toEqual([status, 409, 'ERR_INVALID_STATE']);
      expect((await savedRows(p.ids[0]!)).progress).toHaveLength(0);
    }
    expect((await savedRows(ids[0]!)).progress).toHaveLength(0);
  });

  it('pain and difficulty are required whole numbers 0-10; the note is at most 500 characters', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }]);
    const { agent } = appAt();
    const bad = async (body: unknown) => {
      const res = await complete(agent, u.cookie, ids[0]!, body);
      expect(res.status).toBe(400);
      expect(json(res).code).toBe('ERR_INVALID_INPUT');
      return json(res).fields;
    };
    expect(await bad({ difficulty: 1 })).toEqual({ pain: 'required' });
    expect(await bad({ pain: 1 })).toEqual({ difficulty: 'required' });
    expect(await bad({})).toEqual({ pain: 'required', difficulty: 'required' });
    expect(await bad({ pain: 11, difficulty: 1 })).toEqual({ pain: 'too_big' });
    expect(await bad({ pain: 1, difficulty: -1 })).toEqual({ difficulty: 'too_small' });
    expect(await bad({ pain: 1.5, difficulty: 1 })).toEqual({ pain: 'invalid' });
    expect(await bad({ pain: '3', difficulty: 1 })).toEqual({ pain: 'invalid' });
    expect(await bad({ pain: 1, difficulty: 1, note: 'x'.repeat(501) })).toEqual({ note: 'too_big' });
    expect((await savedRows(ids[0]!)).progress).toHaveLength(0);
    const ok = await complete(agent, u.cookie, ids[0]!, { pain: 0, difficulty: 10 - 3, note: 'x'.repeat(500) });
    expect(ok.status).toBe(201);
    expect((json(ok).feedback.note as string).length).toBe(500);
  });

  it('an empty note is stored as no note', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }, { exerciseId: ex, week: 1, day: 5 }]);
    const res = await complete(appAt().agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1, note: '' });
    expect(json(res).feedback.note).toBeNull();
  });
});

describe('POST complete: K-13 suspension', () => {
  it('pain at the threshold suspends the plan in the same save, with the reason and the exercise', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise({ name: 'Köprü kurma' });
    const { ids, planId } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }, { exerciseId: ex, week: 1, day: 5 }]);
    const res = await complete(appAt().agent, u.cookie, ids[0]!, { pain: 7, difficulty: 4, note: 'batma' });
    expect(res.status).toBe(201);
    const body = completeExerciseResponse.parse(json(res));
    expect(body.plan).toEqual({ id: planId, status: 'suspended' });
    expect(body.suspension).toEqual({ suspendedAt: FIXED_NOW.toISOString(), planExerciseId: ids[0], exerciseName: 'Köprü kurma', reasons: [{ measure: 'pain', value: 7, threshold: 7 }] });
    expect(await planStatus(planId)).toBe('suspended');
    const rows = await savedRows(ids[0]!);
    expect(rows.feedback).toHaveLength(1);
    expect(rows.progress[0]).toMatchObject({ suspendedPlan: true, suspendPainThreshold: 7, suspendDifficultyThreshold: 9 });
    // suspended: nothing else can be marked
    const next = await complete(appAt().agent, u.cookie, ids[1]!, { pain: 1, difficulty: 1 });
    expect(json(next).code).toBe('ERR_INVALID_STATE');
  });

  it('difficulty at the threshold suspends; one below both does not', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids, planId } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }, { exerciseId: ex, week: 1, day: 5 }, { exerciseId: ex, week: 1, day: 4 }]);
    const { agent } = appAt();
    const below = await complete(agent, u.cookie, ids[0]!, { pain: 6, difficulty: 8 });
    expect(json(below).plan.status).toBe('active');
    expect(await planStatus(planId)).toBe('active');
    const res = await complete(agent, u.cookie, ids[1]!, { pain: 1, difficulty: 9 });
    expect(json(res).suspension.reasons).toEqual([{ measure: 'difficulty', value: 9, threshold: 9 }]);
    expect(await planStatus(planId)).toBe('suspended');
  });

  it('both measures over their thresholds are both listed', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }]);
    const res = await complete(appAt().agent, u.cookie, ids[0]!, { pain: 10, difficulty: 10 });
    expect(json(res).suspension.reasons).toEqual([
      { measure: 'pain', value: 10, threshold: 7 },
      { measure: 'difficulty', value: 10, threshold: 9 },
    ]);
  });

  it('the thresholds come from the rule in force, not from the client', async () => {
    await seedClinicalData();
    await db.insert(clinicalRule).values({ ruleKey: 'threshold.default', type: 'threshold', description: 'x', condition: {}, constraint: { painThreshold: 5, difficultyThreshold: 9 }, version: 2, status: 'approved', createdAt: FIXED_NOW });
    const u = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }]);
    const res = await complete(appAt().agent, u.cookie, ids[0]!, { pain: 5, difficulty: 1, threshold: 10, painThreshold: 10 });
    expect(json(res).plan.status).toBe('suspended');
    expect(json(res).suspension.reasons).toEqual([{ measure: 'pain', value: 5, threshold: 5 }]);
  });

  it('an unreadable threshold rule still saves the feedback and suspends, with no reasons', async () => {
    const u = await signUp(); // no clinical rules seeded
    const ex = await seedExercise();
    const { ids, planId } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }, { exerciseId: ex, week: 1, day: 5 }]);
    const res = await complete(appAt().agent, u.cookie, ids[0]!, { pain: 0, difficulty: 0, note: 'iyi' });
    expect(res.status).toBe(201);
    expect(completeExerciseResponse.parse(json(res)).plan.status).toBe('suspended');
    expect(json(res).suspension.reasons).toEqual([]);
    const rows = await savedRows(ids[0]!);
    expect(rows.feedback).toHaveLength(1);
    expect(rows.progress[0]).toMatchObject({ suspendedPlan: true, suspendPainThreshold: null });
    expect(await planStatus(planId)).toBe('suspended');
  });

  it('the last open exercise crossing a threshold suspends the plan first and never completes it', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids, planId } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }, { exerciseId: ex, week: 1, day: 5 }]);
    const { agent } = appAt();
    expect(json(await complete(agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1 })).plan.status).toBe('active');
    const res = await complete(agent, u.cookie, ids[1]!, { pain: 8, difficulty: 1 });
    expect(json(res).plan.status).toBe('suspended');
    expect(await planStatus(planId)).toBe('suspended');
  });
});

describe('POST complete: K-15 all done and K-17 locked', () => {
  it('the last open exercise below the thresholds completes the plan', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids, planId } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }, { exerciseId: ex, week: 1, day: 5 }]);
    const { agent } = appAt();
    expect(json(await complete(agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1 })).plan.status).toBe('active');
    const res = await complete(agent, u.cookie, ids[1]!, { pain: 2, difficulty: 2 });
    expect(json(res)).toMatchObject({ plan: { id: planId, status: 'completed' }, suspension: null });
    expect(completeExerciseResponse.parse(json(res))).toBeTruthy();
    expect(await planStatus(planId)).toBe('completed');
  });

  it('a locked exercise cannot be marked and does not hold back completion', async () => {
    await seedClinicalData();
    const u = await signUp();
    const open = await seedExercise();
    const locked = await seedExercise({ approvalRemoved: true });
    const { ids, planId } = await setup(u.id, [{ exerciseId: locked, week: 1, day: 6 }, { exerciseId: open, week: 1, day: 6 }]);
    const { agent } = appAt();
    const refused = await complete(agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1 });
    expect(refused.status).toBe(409);
    expect(json(refused).code).toBe('ERR_INVALID_STATE');
    expect((await savedRows(ids[0]!)).progress).toHaveLength(0);
    expect((await savedRows(ids[0]!)).feedback).toHaveLength(0);
    const res = await complete(agent, u.cookie, ids[1]!, { pain: 1, difficulty: 1 });
    expect(json(res).plan.status).toBe('completed');
    expect(await planStatus(planId)).toBe('completed');
  });

  it('an open exercise locked in the panel does not hold back completion of the others', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const b = await seedExercise();
    const { ids, planId } = await setup(u.id, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: b, week: 1, day: 5 }]);
    const { agent } = appAt();
    await db.update(exercise).set({ approvalRemoved: true }).where(eq(exercise.id, b));
    const res = await complete(agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1 });
    expect(json(res).plan.status).toBe('completed');
    expect(await planStatus(planId)).toBe('completed');
  });
});

describe('today reflects the marks and the suspension', () => {
  it('counts a done exercise and leaves a locked one out', async () => {
    await seedClinicalData();
    const u = await signUp();
    const a = await seedExercise();
    const b = await seedExercise();
    const locked = await seedExercise({ approvalRemoved: true });
    const { ids } = await setup(u.id, [{ exerciseId: a, week: 1, day: 6 }, { exerciseId: b, week: 1, day: 6 }, { exerciseId: locked, week: 1, day: 6 }]);
    const { agent } = appAt();
    await complete(agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1 });
    const today = json(await agent.get('/api/today').set('Cookie', u.cookie));
    expect(today).toMatchObject({ state: 'active', doneCount: 1, totalCount: 2, nextPlanExerciseId: ids[1] });
  });

  it('a suspended plan shows the real suspension: time, exercise and reasons', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise({ name: 'Köprü kurma' });
    const other = await seedExercise({ name: 'Başka' });
    const { ids } = await setup(u.id, [{ exerciseId: other, week: 1, day: 1 }, { exerciseId: ex, week: 1, day: 6 }]);
    const { agent } = appAt();
    await complete(agent, u.cookie, ids[1]!, { pain: 9, difficulty: 1 });
    const today = json(await agent.get('/api/today').set('Cookie', u.cookie));
    expect(today.state).toBe('suspended');
    expect(today.suspension).toEqual({ suspendedAt: FIXED_NOW.toISOString(), planExerciseId: ids[1], exerciseName: 'Köprü kurma', reasons: [{ measure: 'pain', value: 9, threshold: 7 }] });
  });

  it('the all-done plan is shown as completed with its summary', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }]);
    const { agent } = appAt();
    await complete(agent, u.cookie, ids[0]!, { pain: 1, difficulty: 1 });
    const today = json(await agent.get('/api/today').set('Cookie', u.cookie));
    expect(today).toMatchObject({ state: 'completed', summary: { doneCount: 1, totalCount: 1, percent: 100 } });
  });

  it('an active plan whose unlocked exercises are all done is closed when opened (K-15)', async () => {
    await seedClinicalData();
    const u = await signUp();
    const ex = await seedExercise();
    const { ids, planId } = await setup(u.id, [{ exerciseId: ex, week: 1, day: 6 }]);
    const t = new Date(FIXED_NOW);
    await db.insert(progressRecord).values({ planId, planExerciseId: ids[0]!, recordedAt: t });
    await db.insert(feedback).values({ planId, planExerciseId: ids[0]!, recordedAt: t, pain: 1, difficulty: 1 });
    const today = json(await appAt().agent.get("/api/today").set("Cookie", u.cookie));
    expect(today.state).toBe('completed');
    expect(await planStatus(planId)).toBe('completed');
  });
});

describe('expert panel reads the marks (K-19, K-20)', () => {
  it('shows progress, the mark times and the feedback that suspended the plan; locked items are not counted', async () => {
    await seedClinicalData();
    const u = await signUp();
    const expert = await signUp('expert');
    const a = await seedExercise({ name: 'Boyun yana esnetme' });
    const b = await seedExercise();
    const locked = await seedExercise({ approvalRemoved: true });
    const { ids, planId } = await setup(u.id, [{ exerciseId: a, week: 1, day: 5 }, { exerciseId: b, week: 1, day: 6 }, { exerciseId: locked, week: 1, day: 6 }]);
    const { agent } = appAt();
    await complete(agent, u.cookie, ids[1]!, { pain: 2, difficulty: 3, note: 'iyiydi' });
    const mid = (await agent.get(`/api/panel/plans/${planId}`).set('Cookie', expert.cookie)).body as {
      progress: unknown;
      lastMarkedAt: string;
      suspension: unknown;
      weeks: { days: { items: { planExerciseId: number; done: boolean; pain: number | null; note: string | null }[] }[] }[];
    };
    expect(mid.progress).toEqual({ done: 1, total: 2, percent: 50 });
    expect(mid.lastMarkedAt).toBe(FIXED_NOW.toISOString());
    expect(mid.suspension).toBeNull();
    const item = mid.weeks.flatMap((w) => w.days).flatMap((d) => d.items).find((i) => i.planExerciseId === ids[1]);
    expect(item).toMatchObject({ done: true, pain: 2, note: 'iyiydi' });

    await complete(agent, u.cookie, ids[0]!, { pain: 8, difficulty: 4 });
    const after = (await agent.get(`/api/panel/plans/${planId}`).set('Cookie', expert.cookie)).body as { suspension: unknown; progress: unknown };
    expect(after.suspension).toEqual({ day: '2027-03-15', exerciseName: 'Boyun yana esnetme', pain: 8, difficulty: 4, painThreshold: 7, difficultyThreshold: 9 });
    expect(after.progress).toEqual({ done: 2, total: 2, percent: 100 });
    const list = (await agent.get('/api/panel/plans').set('Cookie', expert.cookie)).body as { items: { progress: unknown }[] };
    expect(list.items[0]!.progress).toEqual({ done: 2, total: 2, percent: 100 });
  });
});
