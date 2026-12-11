import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AiError, type AiProvider } from '../../src/ai/index.js';
import { clinicalRule } from '../../src/db/schema/clinical-rule.js';
import { exercise } from '../../src/db/schema/exercise.js';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { clearTables, closeTestDb, db } from '../helpers/test-db.js';
import { createPlanResponse } from '../../src/plan/contract.js';
import {
  buildPlanApp,
  insertVersion,
  resetPlanTables,
  seedClinicalData,
  seedExercise,
  seedSurvey,
  signUp,
  spyProvider,
} from './helpers.js';

// KAPSAM § 4.4 K-4 (risk before AI), K-5 (strict order, one transaction), K-6, K-7, K-8 (ruleVersion stored),
// K-9 (one open plan), K-2 (own plans), AI errors.

async function plans() {
  return db.select().from(exercisePlan);
}

beforeAll(resetPlanTables);
beforeEach(async () => {
  await resetPlanTables();
  await seedClinicalData();
});
afterAll(async () => {
  await resetPlanTables();
  await closeTestDb();
});

describe('K-4 risky never reaches the AI', () => {
  it('answers 200 risky with reasons and makes no AI call and no plan', async () => {
    const { provider, calls } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    await seedExercise();
    const { id, cookie } = await signUp();
    await seedSurvey(id, { redFlags: ['night_pain'], recentSurgery: true });

    const res = await agent.post('/api/plans').set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      outcome: 'risky',
      reasons: [
        { kind: 'red_flag', key: 'night_pain', label: 'Geceleri geçmeyen ağrı' },
        { kind: 'recent_surgery' },
      ],
    });
    expect(calls).toHaveLength(0);
    expect(await plans()).toHaveLength(0);
  });

  it('trauma history alone is risky', async () => {
    const { provider, calls } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    const { id, cookie } = await signUp();
    await seedSurvey(id, { traumaHistory: true });
    const res = await agent.post('/api/plans').set('Cookie', cookie);
    expect(res.body).toEqual({ outcome: 'risky', reasons: [{ kind: 'trauma_history' }] });
    expect(calls).toHaveLength(0);
  });

  it('a red flag without a rule is ERR_RULE_NOT_FOUND, no AI call', async () => {
    const { provider, calls } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    await seedExercise();
    const { id, cookie } = await signUp();
    await seedSurvey(id, { redFlags: ['unknown_flag'] });
    const res = await agent.post('/api/plans').set('Cookie', cookie);
    expect(res.status).toBe(500);
    expect((res.body as { code: string }).code).toBe('ERR_RULE_NOT_FOUND');
    expect(calls).toHaveLength(0);
  });

  it('a missing survey is ERR_INVALID_INPUT without fields, no AI call', async () => {
    const { provider, calls } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    const { cookie } = await signUp();
    const res = await agent.post('/api/plans').set('Cookie', cookie);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT' });
    expect(calls).toHaveLength(0);
  });
});

describe('K-5 / K-7 / K-8 a plan is created from approved candidates only', () => {
  it('saves a pending plan with ruleVersion, promptVersion and exercise versions, matching the contract', async () => {
    const { provider, calls } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    const good = await seedExercise({ name: 'Köprü' });
    const unapproved = await seedExercise({ approved: false });
    const otherRegion = await seedExercise({ region: 'neck' });
    const contra = await seedExercise({ contraindications: ['diabetes'] });
    const removed = await seedExercise({ approvalRemoved: true });
    const { id, cookie } = await signUp();
    await seedSurvey(id, { chronicConditions: ['Diabetes '] });

    const res = await agent.post('/api/plans').set('Cookie', cookie).send({ userId: 999, status: 'active', surveyId: 5 });

    expect(res.status).toBe(201);
    const parsed = createPlanResponse.parse(res.body);
    if (parsed.outcome !== 'created') throw new Error('expected created');
    expect(parsed.plan.status).toBe('pending_approval');
    expect(parsed.plan.startDate).toBeNull();
    // K-7: only the approved, in-region, non-contraindicated exercise is offered
    expect(calls[0]!.candidates.map((c) => c.exerciseId)).toEqual([good]);
    for (const excluded of [unapproved, otherRegion, contra, removed]) {
      expect(calls[0]!.candidates.map((c) => c.exerciseId)).not.toContain(excluded);
    }
    const rows = await db.select().from(planExercise);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.exerciseId === good && r.exerciseVersion === 1)).toBe(true);
    const [plan] = await plans();
    expect(plan).toMatchObject({ userId: id, status: 'pending_approval', ruleVersion: 1, promptVersion: 'plan-v2', generator: 'ai' });
    expect(plan!.startDate).toBeNull();
  });

  it('K-8 drops suggestions outside the library or the limits; none left is ERR_PLAN_NOT_CREATED and nothing is saved', async () => {
    const good = await seedExercise();
    const { provider } = spyProvider(() => [
      { exerciseId: good, week: 1, day: 1, sets: 99, reps: 10, durationSeconds: null }, // sets above the limit
      { exerciseId: 424242, week: 1, day: 2, sets: 2, reps: 10, durationSeconds: null }, // not in the library
    ]);
    const { agent } = buildPlanApp({ ai: provider });
    const { id, cookie } = await signUp();
    await seedSurvey(id);
    const res = await agent.post('/api/plans').set('Cookie', cookie);
    expect(res.status).toBe(422);
    expect((res.body as { code: string }).code).toBe('ERR_PLAN_NOT_CREATED');
    expect(await plans()).toHaveLength(0);
    expect(await db.select().from(planExercise)).toHaveLength(0);
  });

  it('keeps passing suggestions and drops the failing ones', async () => {
    const good = await seedExercise();
    const { provider } = spyProvider(() => [
      { exerciseId: good, week: 1, day: 1, sets: 2, reps: 10, durationSeconds: null },
      { exerciseId: good, week: 1, day: 2, sets: 99, reps: 10, durationSeconds: null },
    ]);
    const { agent } = buildPlanApp({ ai: provider });
    const { id, cookie } = await signUp();
    await seedSurvey(id);
    const res = await agent.post('/api/plans').set('Cookie', cookie);
    expect(res.status).toBe(201);
    expect(await db.select().from(planExercise)).toHaveLength(1);
  });

  it('an empty candidate list is ERR_PLAN_NOT_CREATED and the AI is not called', async () => {
    await seedExercise({ approved: false });
    const { provider, calls } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    const { id, cookie } = await signUp();
    await seedSurvey(id);
    const res = await agent.post('/api/plans').set('Cookie', cookie);
    expect(res.status).toBe(422);
    expect(calls).toHaveLength(0);
  });

  it('K-8 uses only the current version: a newer unapproved version removes the exercise from the candidates', async () => {
    const id = await seedExercise();
    await insertVersion(id, 2, { approved: false });
    const { provider, calls } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    const owner = await signUp();
    await seedSurvey(owner.id);
    const res = await agent.post('/api/plans').set('Cookie', owner.cookie);
    expect(res.status).toBe(422);
    expect(calls).toHaveLength(0);
  });

  it('stores the highest rule version in force', async () => {
    await clearTables(clinicalRule);
    await seedRulesVersion(4);
    await seedExercise();
    const { provider } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    const { id, cookie } = await signUp();
    await seedSurvey(id);
    expect((await agent.post('/api/plans').set('Cookie', cookie)).status).toBe(201);
    expect((await plans())[0]!.ruleVersion).toBe(4);
  });
});

async function seedRulesVersion(version: number) {
  await db.insert(clinicalRule).values([
    { ruleKey: 'red_flag.night_pain', type: 'red_flag', description: 'x', condition: { symptom: 'night_pain' }, constraint: {}, version, status: 'approved', createdAt: new Date() },
    { ruleKey: 'threshold.default', type: 'threshold', description: 'x', condition: {}, constraint: { painThreshold: 7, difficultyThreshold: 9 }, version: 1, status: 'approved', createdAt: new Date() },
  ]);
}

describe('K-5 one transaction', () => {
  it('a failure while saving leaves no plan and no plan exercise', async () => {
    await seedExercise();
    const { provider } = spyProvider();
    const { agent } = buildPlanApp({
      ai: provider,
      beforeCommit: () => Promise.reject(new Error('disk full')),
    });
    const { id, cookie } = await signUp();
    await seedSurvey(id);
    const res = await agent.post('/api/plans').set('Cookie', cookie);
    expect(res.status).toBe(500);
    expect(await plans()).toHaveLength(0);
    expect(await db.select().from(planExercise)).toHaveLength(0);
  });
});

describe('AI errors map to ERR_AI_*', () => {
  async function run(provider: AiProvider, timeoutMs?: number) {
    await seedExercise();
    const { agent } = buildPlanApp({ ai: provider, ...(timeoutMs ? { aiTimeoutMs: timeoutMs } : {}) });
    const { id, cookie } = await signUp();
    await seedSurvey(id);
    const res = await agent.post('/api/plans').set('Cookie', cookie);
    expect(await plans()).toHaveLength(0);
    return res;
  }

  it('invalid answer is 502 ERR_AI_INVALID_RESPONSE', async () => {
    const res = await run({ suggest: () => Promise.resolve([{ exerciseId: 1, week: 9 }]) });
    expect(res.status).toBe(502);
    expect((res.body as { code: string }).code).toBe('ERR_AI_INVALID_RESPONSE');
  });

  it('timeout is 504 ERR_AI_TIMEOUT', async () => {
    const res = await run({ suggest: () => new Promise(() => undefined) }, 50);
    expect(res.status).toBe(504);
    expect((res.body as { code: string }).code).toBe('ERR_AI_TIMEOUT');
  });

  it('a provider failure is 503 ERR_AI_UNAVAILABLE and never echoes the message', async () => {
    const res = await run({ suggest: () => Promise.reject(new Error('secret survey text')) });
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ code: 'ERR_AI_UNAVAILABLE' });
  });

  it('a provider-thrown AiError keeps its code', async () => {
    const res = await run({ suggest: () => Promise.reject(new AiError('ERR_AI_TIMEOUT')) });
    expect(res.status).toBe(504);
  });
});

describe('K-9 one open plan', () => {
  it('a second request while a plan is open is ERR_INVALID_STATE, for every open status', async () => {
    for (const status of ['pending_approval', 'active', 'suspended', 'under_review'] as const) {
      await resetPlanTables();
      await seedClinicalData();
      await seedExercise();
      const { provider, calls } = spyProvider();
      const { agent } = buildPlanApp({ ai: provider });
      const { id, cookie } = await signUp();
      const surveyId = await seedSurvey(id);
      await db.insert(exercisePlan).values({ userId: id, surveyId, status, ruleVersion: 1, promptVersion: 'plan-v1', createdAt: new Date() });
      const res = await agent.post('/api/plans').set('Cookie', cookie);
      expect(res.status).toBe(409);
      expect((res.body as { code: string }).code).toBe('ERR_INVALID_STATE');
      expect(calls).toHaveLength(0);
    }
  });

  it('allows a new request after a completed or terminated plan', async () => {
    await seedExercise();
    const { provider } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    const { id, cookie } = await signUp();
    const surveyId = await seedSurvey(id);
    for (const status of ['completed', 'terminated'] as const) {
      await db.insert(exercisePlan).values({ userId: id, surveyId, status, ruleVersion: 1, promptVersion: 'plan-v1', createdAt: new Date() });
    }
    expect((await agent.post('/api/plans').set('Cookie', cookie)).status).toBe(201);
  });

  it('two requests at once make one plan', async () => {
    await seedExercise();
    const { provider } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    const { id, cookie } = await signUp();
    await seedSurvey(id);
    const results = await Promise.all([
      agent.post('/api/plans').set('Cookie', cookie),
      agent.post('/api/plans').set('Cookie', cookie),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await plans()).toHaveLength(1);
  });

  it('another user having an open plan does not block this user', async () => {
    await seedExercise();
    const { provider } = spyProvider();
    const { agent } = buildPlanApp({ ai: provider });
    const other = await signUp();
    const otherSurvey = await seedSurvey(other.id);
    await db.insert(exercisePlan).values({ userId: other.id, surveyId: otherSurvey, status: 'active', ruleVersion: 1, promptVersion: 'plan-v1', createdAt: new Date() });
    const mine = await signUp();
    await seedSurvey(mine.id);
    expect((await agent.post('/api/plans').set('Cookie', mine.cookie)).status).toBe(201);
  });
});

describe('K-2 access', () => {
  it('signed-out is 401; expert and admin are 403', async () => {
    const { agent } = buildPlanApp();
    for (const res of [await agent.post('/api/plans'), await agent.get('/api/plans/pending'), await agent.post('/api/plans/1/approve'), await agent.post('/api/plans/1/reject')]) {
      expect(res.status).toBe(401);
    }
    for (const role of ['expert', 'admin'] as const) {
      const { cookie } = await signUp(role);
      for (const res of [
        await agent.post('/api/plans').set('Cookie', cookie),
        await agent.get('/api/plans/pending').set('Cookie', cookie),
        await agent.post('/api/plans/1/approve').set('Cookie', cookie),
        await agent.post('/api/plans/1/reject').set('Cookie', cookie),
      ]) {
        expect(res.status).toBe(403);
        expect((res.body as { code: string }).code).toBe('ERR_FORBIDDEN');
      }
    }
  });

  it('GET /pending returns only the own pending plan', async () => {
    await seedExercise();
    const { agent } = buildPlanApp();
    const a = await signUp();
    const b = await signUp();
    await seedSurvey(a.id);
    await seedSurvey(b.id);
    expect((await agent.post('/api/plans').set('Cookie', a.cookie)).status).toBe(201);
    const forA = await agent.get('/api/plans/pending').set('Cookie', a.cookie);
    expect((forA.body as { plan: { id: number } | null }).plan).not.toBeNull();
    const forB = await agent.get('/api/plans/pending').set('Cookie', b.cookie);
    expect(forB.body).toEqual({ plan: null });
  });
});

describe('K-8 a plan exercise stores sets and the value of its own measure (İP-51a)', () => {
  it('sends measure and only the own range to the AI, and stores the unused value as null whatever the AI answered', async () => {
    const reps = await seedExercise();
    const hold = await seedExercise({ measure: 'duration' });
    // the AI fills both values for both exercises: the unused one must be ignored and stored as null
    const { provider, calls } = spyProvider((ids) => ids.map((exerciseId) => ({ exerciseId, week: 1, day: 1, sets: 2, reps: 8, durationSeconds: 45 })));
    const { agent } = buildPlanApp({ ai: provider });
    const { id, cookie } = await signUp();
    await seedSurvey(id);
    expect((await agent.post('/api/plans').set('Cookie', cookie)).status).toBe(201);

    const byId = new Map(calls[0]!.candidates.map((c) => [c.exerciseId, c]));
    expect(byId.get(reps)).toMatchObject({ measure: 'reps', repsMin: 5, repsMax: 15, durationMin: null, durationMax: null });
    expect(byId.get(hold)).toMatchObject({ measure: 'duration', repsMin: null, repsMax: null, durationMin: 30, durationMax: 120 });
    const rows = await db.select().from(planExercise);
    expect(rows.find((r) => r.exerciseId === reps)).toMatchObject({ sets: 2, reps: 8, durationSeconds: null });
    expect(rows.find((r) => r.exerciseId === hold)).toMatchObject({ sets: 2, reps: null, durationSeconds: 45 });
    const detail = await agent.get('/api/plans/pending').set('Cookie', cookie);
    const items = (detail.body as { plan: { weeks: { days: { exercises: { exerciseId: number; reps: number | null; durationSeconds: number | null }[] }[] }[] } }).plan.weeks[0]!.days[0]!.exercises;
    expect(items.find((e) => e.exerciseId === hold)).toMatchObject({ reps: null, durationSeconds: 45 });
  });
});

describe('PlanExercise.locked and mode', () => {
  it('shows a locked exercise as locked and derives timed mode from the measure', async () => {
    const hold = await seedExercise({ measure: 'duration' });
    const { provider } = spyProvider((ids) => ids.map((exerciseId) => ({ exerciseId, week: 1, day: 1, sets: 2, reps: null, durationSeconds: 30 })));
    const { agent } = buildPlanApp({ ai: provider });
    const { id, cookie } = await signUp();
    await seedSurvey(id);
    await agent.post('/api/plans').set('Cookie', cookie);
    await db.update(exercise).set({ approvalRemoved: true }).where(eq(exercise.id, hold));
    const res = await agent.get('/api/plans/pending').set('Cookie', cookie);
    const day = (res.body as { plan: { weeks: { days: { exercises: { mode: string; locked: boolean }[] }[] }[] } }).plan.weeks[0]!.days[0]!;
    expect(day.exercises[0]).toMatchObject({ mode: 'timed', locked: true });
  });
});
