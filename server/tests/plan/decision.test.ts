import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { exercisePlan } from '../../src/db/schema/plan.js';
import { closeTestDb, db } from '../helpers/test-db.js';
import { buildPlanApp, FIXED_NOW, resetPlanTables, seedClinicalData, seedExercise, seedSurvey, signUp } from './helpers.js';

// KAPSAM § 4.4 K-11 (approve / reject), K-10 (dates), K-2 (own plans), K-27 (rate limit).

async function pendingPlan(userId: number, status: 'pending_approval' | 'active' | 'terminated' = 'pending_approval') {
  const surveyId = await seedSurvey(userId);
  const [created] = await db
    .insert(exercisePlan)
    .values({ userId, surveyId, status, ruleVersion: 1, promptVersion: 'plan-v1', createdAt: FIXED_NOW })
    .$returningId();
  return created!.id;
}

async function statusOf(planId: number) {
  const [row] = await db.select().from(exercisePlan).where(eq(exercisePlan.id, planId));
  return row!;
}

const { agent } = buildPlanApp();

beforeAll(resetPlanTables);
beforeEach(resetPlanTables);
afterAll(async () => {
  await resetPlanTables();
  await closeTestDb();
});

describe('K-11 approve', () => {
  it('makes a pending plan active, day 1 = today in Istanbul, end = day 28', async () => {
    const { id, cookie } = await signUp();
    const planId = await pendingPlan(id);
    const res = await agent.post(`/api/plans/${planId}/approve`).set('Cookie', cookie).send({ status: 'completed', startDate: '2000-01-01' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ plan: { id: planId, status: 'active', startDate: '2027-03-15', endDate: '2027-04-11' } });
    const row = await statusOf(planId);
    expect(row).toMatchObject({ status: 'active', startDate: '2027-03-15', endDate: '2027-04-11' });
  });

  it('uses the Istanbul day, not the UTC day (21:30 UTC is already the next day)', async () => {
    const late = buildPlanApp({ now: () => new Date('2027-03-15T21:30:00Z') });
    const { id, cookie } = await signUp();
    const planId = await pendingPlan(id);
    const res = await late.agent.post(`/api/plans/${planId}/approve`).set('Cookie', cookie);
    expect((res.body as { plan: { startDate: string } }).plan.startDate).toBe('2027-03-16');
  });

  it('a plan that is not pending cannot be approved or rejected (ERR_INVALID_STATE) and stays unchanged', async () => {
    const { id, cookie } = await signUp();
    for (const status of ['active', 'terminated'] as const) {
      const planId = await pendingPlan(id, status);
      for (const action of ['approve', 'reject']) {
        const res = await agent.post(`/api/plans/${planId}/${action}`).set('Cookie', cookie);
        expect(res.status).toBe(409);
        expect((res.body as { code: string }).code).toBe('ERR_INVALID_STATE');
      }
      expect((await statusOf(planId)).status).toBe(status);
    }
  });

  it('approving twice: the second answer is ERR_INVALID_STATE', async () => {
    const { id, cookie } = await signUp();
    const planId = await pendingPlan(id);
    expect((await agent.post(`/api/plans/${planId}/approve`).set('Cookie', cookie)).status).toBe(200);
    expect((await agent.post(`/api/plans/${planId}/approve`).set('Cookie', cookie)).status).toBe(409);
  });

  it('a decision at the same time is made once', async () => {
    const { id, cookie } = await signUp();
    const planId = await pendingPlan(id);
    const results = await Promise.all([
      agent.post(`/api/plans/${planId}/approve`).set('Cookie', cookie),
      agent.post(`/api/plans/${planId}/reject`).set('Cookie', cookie),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });
});

describe('K-11 reject', () => {
  it('terminates a pending plan without dates and frees the user for a new request (K-9)', async () => {
    await seedClinicalData();
    await seedExercise();
    const { id, cookie } = await signUp();
    const planId = await pendingPlan(id);
    const res = await agent.post(`/api/plans/${planId}/reject`).set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ plan: { id: planId, status: 'terminated', startDate: null, endDate: null } });
    expect(await statusOf(planId)).toMatchObject({ status: 'terminated', startDate: null, endDate: null });
    const pending = await agent.get('/api/plans/pending').set('Cookie', cookie);
    expect(pending.body).toEqual({ plan: null });
  });
});

describe('K-2 own plans only', () => {
  it('another user plan and an unknown id both answer ERR_FORBIDDEN and nothing changes', async () => {
    const owner = await signUp();
    const intruder = await signUp();
    const planId = await pendingPlan(owner.id);
    for (const target of [planId, planId + 1000]) {
      for (const action of ['approve', 'reject']) {
        const res = await agent.post(`/api/plans/${target}/${action}`).set('Cookie', intruder.cookie);
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ code: 'ERR_FORBIDDEN' });
      }
    }
    expect((await statusOf(planId)).status).toBe('pending_approval');
  });

  it('a bad plan id is ERR_INVALID_INPUT with fields.planId', async () => {
    const { cookie } = await signUp();
    const res = await agent.post('/api/plans/abc/approve').set('Cookie', cookie);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { planId: 'invalid' } });
  });
});

describe('K-27 plan requests are rate-limited', () => {
  it('answers ERR_RATE_LIMITED after the limit', async () => {
    const limited = buildPlanApp({ requestLimit: 2 });
    const { cookie } = await signUp();
    for (let i = 0; i < 2; i += 1) {
      const res = await limited.agent.post('/api/plans').set('Cookie', cookie);
      expect(res.status).not.toBe(429); // no survey -> 400, still counted
    }
    const res = await limited.agent.post('/api/plans').set('Cookie', cookie);
    expect(res.status).toBe(429);
    expect(res.body).toEqual({ code: 'ERR_RATE_LIMITED' });
  });

  it('counts per signed-in user, not per IP address (a shared network is not stopped)', async () => {
    const limited = buildPlanApp({ requestLimit: 1 });
    const a = await signUp();
    const b = await signUp();
    expect((await limited.agent.post('/api/plans').set('Cookie', a.cookie)).status).toBe(400);
    expect((await limited.agent.post('/api/plans').set('Cookie', a.cookie)).status).toBe(429);
    expect((await limited.agent.post('/api/plans').set('Cookie', b.cookie)).status).toBe(400);
  });
});
