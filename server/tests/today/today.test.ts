import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Express } from 'express';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { createTodayRouter } from '../../src/today/router.js';
import { examples, getTodayResponse } from '../../src/today/contract.js';
import { buildTestApp } from '../helpers/test-app.js';
import { closeTestDb, db } from '../helpers/test-db.js';
import { FIXED_NOW, resetPlanTables, seedExercise, seedSurvey, signUp } from '../plan/helpers.js';

// GET /api/today: every state, the K-15 end-date check, locked exercises, K-2 (own plan only, role user).
// Done marks need progress records (İP-23a); the counters with marks are tested in build.test.ts.

beforeEach(resetPlanTables);
afterAll(async () => {
  await resetPlanTables();
  await closeTestDb();
});

function appAt(now: Date) {
  return buildTestApp({ routes: (app: Express) => mountRouter(app, '/api/today', createTodayRouter({ now: () => now })) });
}
const at = (iso: string) => new Date(iso);

interface Body {
  state: string;
  date: string;
  susOffer: boolean;
  plan?: unknown;
  summary?: unknown;
  thisWeek?: unknown;
  day?: number;
  isRestDay?: boolean;
  code?: string;
}
type Agent = ReturnType<typeof appAt>['agent'];
async function fetchToday(agent: Agent, cookie?: string): Promise<{ status: number; body: Body }> {
  const req = agent.get('/api/today');
  const res = await (cookie ? req.set('Cookie', cookie) : req);
  return { status: res.status, body: res.body as Body };
}

async function plan(
  userId: number,
  surveyId: number,
  status: (typeof exercisePlan.$inferInsert)['status'],
  dates: { startDate: string; endDate: string } | null,
  exerciseIds: number[] = [],
) {
  const [created] = await db
    .insert(exercisePlan)
    .values({
      userId,
      surveyId,
      status,
      startDate: dates?.startDate ?? null,
      endDate: dates?.endDate ?? null,
      ruleVersion: 1,
      promptVersion: 'plan-v1',
      createdAt: FIXED_NOW,
    })
    .$returningId();
  for (const week of [1, 2, 3, 4]) {
    for (const day of [1, 2, 3, 4, 5, 6]) {
      for (const exerciseId of exerciseIds) {
        await db.insert(planExercise).values({ planId: created!.id, exerciseId, exerciseVersion: 1, week, day, sets: 2, reps: 10, durationSeconds: 60 });
      }
    }
  }
  return created!.id;
}

describe('GET /api/today states', () => {
  it('no survey -> no_survey', async () => {
    const u = await signUp();
    const res = await fetchToday(appAt(FIXED_NOW).agent, u.cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ state: 'no_survey', date: '2027-03-15', susOffer: false });
    expect(getTodayResponse.parse(res.body)).toBeTruthy();
    expect(Object.keys(res.body).sort()).toEqual(Object.keys(examples.noSurvey).sort());
  });

  it('survey but no plan -> no_plan; a rejected plan too', async () => {
    const u = await signUp();
    const surveyId = await seedSurvey(u.id);
    const { agent } = appAt(FIXED_NOW);
    expect((await fetchToday(agent, u.cookie)).body.state).toBe('no_plan');
    await plan(u.id, surveyId, 'terminated', null);
    const res = await fetchToday(agent, u.cookie);
    expect(res.body).toEqual({ state: 'no_plan', date: '2027-03-15', susOffer: false });
  });

  it('pending plan -> pending_approval with null dates', async () => {
    const u = await signUp();
    const id = await plan(u.id, await seedSurvey(u.id), 'pending_approval', null, [await seedExercise()]);
    const res = await fetchToday(appAt(FIXED_NOW).agent, u.cookie);
    expect(res.body).toEqual({
      state: 'pending_approval',
      date: '2027-03-15',
      susOffer: false,
      plan: { id, status: 'pending_approval', startDate: null, endDate: null },
    });
    expect(Object.keys(res.body).sort()).toEqual(Object.keys(examples.pendingApproval).sort());
  });

  it('under_review -> under_review with the plan only', async () => {
    const u = await signUp();
    const id = await plan(u.id, await seedSurvey(u.id), 'under_review', { startDate: '2027-03-10', endDate: '2027-04-06' }, [await seedExercise()]);
    const res = await fetchToday(appAt(FIXED_NOW).agent, u.cookie);
    expect(res.body).toEqual({
      state: 'under_review',
      date: '2027-03-15',
      susOffer: false,
      plan: { id, status: 'under_review', startDate: '2027-03-10', endDate: '2027-04-06' },
    });
  });

  it('active -> today, week 1 strip across a month boundary, locked exercise listed but not counted', async () => {
    const u = await signUp();
    const a = await seedExercise({ name: 'Bir' });
    const locked = await seedExercise({ name: 'Kilitli', approvalRemoved: true });
    await plan(u.id, await seedSurvey(u.id), 'active', { startDate: '2027-03-28', endDate: '2027-04-24' }, [a, locked]);
    const res = await fetchToday(appAt(at('2027-04-02T09:00:00Z')).agent, u.cookie);
    expect(res.status).toBe(200);
    const body = getTodayResponse.parse(res.body);
    if (body.state !== 'active') throw new Error('expected active');
    expect(body.date).toBe('2027-04-02');
    expect(body.week).toBe(1);
    expect(body.day).toBe(6);
    expect(body.isRestDay).toBe(false);
    expect(body.exercises.map((e) => [e.name, e.locked])).toEqual([['Bir', false], ['Kilitli', true]]);
    expect(body.totalCount).toBe(1);
    expect(body.doneCount).toBe(0);
    expect(body.nextPlanExerciseId).toBe(body.exercises[0]!.id);
    expect(body.missedThisWeek).toHaveLength(5); // days 1-5 of the week, one counted exercise each
    expect(body.missedThisWeek[0]!.date).toBe('2027-04-01');
    expect(body.thisWeek.days.map((d) => d.date)).toEqual([
      '2027-03-28', '2027-03-29', '2027-03-30', '2027-03-31', '2027-04-01', '2027-04-02', '2027-04-03',
    ]);
    expect(body.thisWeek.days.map((d) => d.total)).toEqual([1, 1, 1, 1, 1, 1, 0]); // day 7 is a rest day
    expect(body.tomorrowExerciseCount).toBe(0);
    expect(Object.keys(res.body).sort()).toEqual(Object.keys(examples.active).sort());
  });

  it('day after the Istanbul midnight counts as the next day (K-10)', async () => {
    const u = await signUp();
    await plan(u.id, await seedSurvey(u.id), 'active', { startDate: '2027-03-28', endDate: '2027-04-24' }, [await seedExercise()]);
    // 21:30 UTC on 2 April is 00:30 on 3 April in Istanbul
    const res = await fetchToday(appAt(at('2027-04-02T21:30:00Z')).agent, u.cookie);
    expect(res.body.date).toBe('2027-04-03');
    expect(res.body.day).toBe(7);
    expect(res.body.isRestDay).toBe(true);
  });

  it('active plan past its end date -> completed (K-15) and saved as completed', async () => {
    const u = await signUp();
    const id = await plan(u.id, await seedSurvey(u.id), 'active', { startDate: '2027-02-01', endDate: '2027-02-28' }, [await seedExercise()]);
    const res = await fetchToday(appAt(FIXED_NOW).agent, u.cookie);
    expect(res.body.state).toBe('completed');
    expect(res.body.plan).toEqual({ id, status: 'completed', startDate: '2027-02-01', endDate: '2027-02-28' });
    expect(res.body.summary).toEqual({ doneCount: 0, totalCount: 24, percent: 0 });
    const [row] = await db.select().from(exercisePlan);
    expect(row!.status).toBe('completed');
    expect(Object.keys(res.body).sort()).toEqual(Object.keys(examples.completed).sort());
  });

  it('a completed plan with no new plan stays completed', async () => {
    const u = await signUp();
    await plan(u.id, await seedSurvey(u.id), 'completed', { startDate: '2027-02-01', endDate: '2027-02-28' }, [await seedExercise()]);
    const res = await fetchToday(appAt(FIXED_NOW).agent, u.cookie);
    expect(res.body.state).toBe('completed');
  });

  it('suspended -> suspension, surveyUpdated false, week card; null week after the last day', async () => {
    const u = await signUp();
    await plan(u.id, await seedSurvey(u.id), 'suspended', { startDate: '2027-03-10', endDate: '2027-04-06' }, [await seedExercise({ name: 'Köprü' })]);
    const { agent } = appAt(FIXED_NOW);
    const res = await fetchToday(agent, u.cookie);
    const body = getTodayResponse.parse(res.body);
    if (body.state !== 'suspended') throw new Error('expected suspended');
    expect(body.surveyUpdated).toBe(false);
    expect(body.suspension.exerciseName).toBe('Köprü');
    expect(body.thisWeek!.week).toBe(1);
    expect(Object.keys(res.body).sort()).toEqual(Object.keys(examples.suspended).sort());
    const later = await fetchToday(appAt(at('2027-04-20T09:00:00Z')).agent, u.cookie);
    expect(later.body.thisWeek).toBeNull();
  });

  it('K-9: the open plan wins over an older completed one', async () => {
    const u = await signUp();
    const surveyId = await seedSurvey(u.id);
    const ex = await seedExercise();
    await plan(u.id, surveyId, 'completed', { startDate: '2027-01-01', endDate: '2027-01-28' }, [ex]);
    await plan(u.id, surveyId, 'pending_approval', null, [ex]);
    const res = await fetchToday(appAt(FIXED_NOW).agent, u.cookie);
    expect(res.body.state).toBe('pending_approval');
  });
});

describe('GET /api/today access (K-2)', () => {
  it('needs a session', async () => {
    const res = await fetchToday(appAt(FIXED_NOW).agent);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('ERR_UNAUTHENTICATED');
  });

  it.each(['expert', 'admin'] as const)('role %s is forbidden', async (role) => {
    const u = await signUp(role);
    const res = await fetchToday(appAt(FIXED_NOW).agent, u.cookie);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('ERR_FORBIDDEN');
  });

  it("never shows another user's plan", async () => {
    const owner = await signUp();
    const other = await signUp();
    await plan(owner.id, await seedSurvey(owner.id), 'active', { startDate: '2027-03-10', endDate: '2027-04-06' }, [await seedExercise()]);
    const { agent } = appAt(FIXED_NOW);
    const res = await fetchToday(agent, other.cookie);
    expect(res.body).toEqual({ state: 'no_survey', date: '2027-03-15', susOffer: false });
    await seedSurvey(other.id);
    expect((await fetchToday(agent, other.cookie)).body.state).toBe('no_plan');
    expect((await fetchToday(agent, owner.cookie)).body.state).toBe('active');
  });
});

describe('contract examples', () => {
  it.each(Object.entries(examples))('example %s parses', (_name, example) => {
    expect(getTodayResponse.parse(example)).toEqual(example);
  });
});

