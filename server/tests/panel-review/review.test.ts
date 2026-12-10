/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument -- supertest bodies are untyped JSON */
import { eq } from 'drizzle-orm';
import type { Express } from 'express';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { planReview } from '../../src/db/schema/panel-review.js';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { createPanelReviewRouter } from '../../src/panel-review/router.js';
import { listResponse, planResponse, decisionsResponse } from '../../src/panel-review/contract.js';
import { buildTestApp } from '../helpers/test-app.js';
import { closeTestDb, clearTables, db } from '../helpers/test-db.js';
import { FIXED_NOW, resetPlanTables, seedClinicalData, seedExercise, seedSurvey, signUp } from '../plan/helpers.js';

// KAPSAM K-19 (anonymous review, one decision per expert, changeable, the plan is never changed), K-2 (roles, no
// identity or role from a body), § 6 (note <= 500 characters), K-17 (locked items not counted).

let clock = new Date('2027-03-20T10:00:00Z');
const { agent } = buildTestApp({
  routes: (app: Express) => mountRouter(app, '/api/panel/plans', createPanelReviewRouter({ now: () => clock })),
});
const BASE = '/api/panel/plans';

async function clearAll(): Promise<void> {
  await clearTables(planReview);
  await resetPlanTables();
}
beforeEach(async () => {
  clock = new Date('2027-03-20T10:00:00Z');
  await clearAll();
  await seedClinicalData();
});
afterAll(async () => {
  await clearAll();
  await closeTestDb();
});

interface PlanSeed {
  status?: typeof exercisePlan.$inferInsert.status;
  createdAt?: Date;
  regions?: ('lower_back' | 'neck' | 'shoulder' | 'knee')[];
  startDate?: string | null;
  approvalRemoved?: boolean;
}

async function seedPlan(userId: number, seed: PlanSeed = {}): Promise<number> {
  const surveyId = await seedSurvey(userId, { painRegions: seed.regions ?? ['lower_back'], chronicConditions: ['diabetes'], redFlags: [] });
  const status = seed.status ?? 'pending_approval';
  const [created] = await db
    .insert(exercisePlan)
    .values({
      userId,
      surveyId,
      status,
      startDate: seed.startDate === undefined ? (status === 'pending_approval' ? null : '2027-03-20') : seed.startDate,
      endDate: status === 'pending_approval' ? null : '2027-04-16',
      ruleVersion: 1,
      promptVersion: 'p1',
      createdAt: seed.createdAt ?? FIXED_NOW,
    })
    .$returningId();
  const exerciseId = await seedExercise({ approvalRemoved: seed.approvalRemoved ?? false });
  await db.insert(planExercise).values({ planId: created!.id, exerciseId, exerciseVersion: 1, week: 1, day: 1, sets: 2, reps: 10, durationSeconds: 60 });
  return created!.id;
}

describe('roles (K-2)', () => {
  it('needs a session, and a user is forbidden', async () => {
    const owner = await signUp('user');
    const planId = await seedPlan(owner.id);
    expect((await agent.get(BASE)).status).toBe(401);
    for (const [method, url] of [['get', BASE], ['get', `${BASE}/${planId}`], ['put', `${BASE}/${planId}/decision`]] as const) {
      const res = await agent[method](url).set('Cookie', owner.cookie).send({ decision: 'suitable' });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('ERR_FORBIDDEN');
    }
  });

  it('lets an admin read but not decide', async () => {
    const admin = await signUp('admin');
    const owner = await signUp('user');
    const planId = await seedPlan(owner.id);
    expect((await agent.get(BASE).set('Cookie', admin.cookie)).status).toBe(200);
    expect((await agent.get(`${BASE}/${planId}`).set('Cookie', admin.cookie)).status).toBe(200);
    const res = await agent.put(`${BASE}/${planId}/decision`).set('Cookie', admin.cookie).send({ decision: 'suitable' });
    expect(res.status).toBe(403);
    expect(await db.select().from(planReview)).toHaveLength(0);
  });
});

describe('decision (K-19)', () => {
  it('keeps one decision per expert, replaced on a second save, and never changes the plan', async () => {
    const owner = await signUp('user');
    const expert = await signUp('expert');
    const planId = await seedPlan(owner.id, { status: 'active' });
    const planBefore = (await db.select().from(exercisePlan).where(eq(exercisePlan.id, planId)))[0];

    const first = await agent.put(`${BASE}/${planId}/decision`).set('Cookie', expert.cookie).send({ decision: 'not_suitable', note: 'Çok yoğun' });
    expect(first.status).toBe(200);
    expect(decisionsResponse.parse(first.body).decisions).toHaveLength(1);
    expect(first.body.decisions[0]).toMatchObject({ decision: 'not_suitable', note: 'Çok yoğun', mine: true });

    clock = new Date('2027-03-21T10:00:00Z');
    const second = await agent.put(`${BASE}/${planId}/decision`).set('Cookie', expert.cookie).send({ decision: 'suitable', note: '' });
    expect(second.body.decisions).toHaveLength(1);
    expect(second.body.decisions[0]).toMatchObject({ decision: 'suitable', note: null, decidedAt: '2027-03-21T10:00:00.000Z' });
    expect(await db.select().from(planReview)).toHaveLength(1);

    const planAfter = (await db.select().from(exercisePlan).where(eq(exercisePlan.id, planId)))[0];
    expect(planAfter).toEqual(planBefore);
  });

  it('lets a second expert decide separately, newest first, and marks only the caller as mine', async () => {
    const owner = await signUp('user');
    const a = await signUp('expert');
    const b = await signUp('expert');
    const planId = await seedPlan(owner.id);
    await agent.put(`${BASE}/${planId}/decision`).set('Cookie', a.cookie).send({ decision: 'suitable' });
    clock = new Date('2027-03-21T10:00:00Z');
    const res = await agent.put(`${BASE}/${planId}/decision`).set('Cookie', b.cookie).send({ decision: 'not_suitable' });
    expect(res.body.decisions.map((d: { decision: string; mine: boolean }) => [d.decision, d.mine])).toEqual([
      ['not_suitable', true],
      ['suitable', false],
    ]);
    const detail = await agent.get(`${BASE}/${planId}`).set('Cookie', a.cookie);
    expect(detail.body.decisions.map((d: { mine: boolean }) => d.mine)).toEqual([false, true]);
  });

  it('validates the body and counts the note in characters', async () => {
    const owner = await signUp('user');
    const expert = await signUp('expert');
    const planId = await seedPlan(owner.id);
    const url = `${BASE}/${planId}/decision`;
    const missing = await agent.put(url).set('Cookie', expert.cookie).send({});
    expect(missing.status).toBe(400);
    // The shared validator reports a missing enum as `invalid`; the doc only says the field is named
    expect(missing.body.fields.decision).toBeDefined();
    const unknown = await agent.put(url).set('Cookie', expert.cookie).send({ decision: 'maybe' });
    expect(unknown.body.fields.decision).toBe('invalid');
    const tooLong = await agent.put(url).set('Cookie', expert.cookie).send({ decision: 'suitable', note: 'a'.repeat(501) });
    expect(tooLong.body.fields.note).toBe('too_big');
    // 500 emoji = 1000 UTF-16 units but 500 characters: accepted
    const emoji = await agent.put(url).set('Cookie', expert.cookie).send({ decision: 'suitable', note: '😀'.repeat(500) });
    expect(emoji.status).toBe(200);
    expect((await agent.put(`${BASE}/99999/decision`).set('Cookie', expert.cookie).send({ decision: 'suitable' })).body.code).toBe('ERR_NOT_FOUND');
  });

  it('never takes the expert from the body (K-2)', async () => {
    const owner = await signUp('user');
    const a = await signUp('expert');
    const b = await signUp('expert');
    const planId = await seedPlan(owner.id);
    await agent.put(`${BASE}/${planId}/decision`).set('Cookie', a.cookie).send({ decision: 'suitable', expertId: b.id, role: 'admin' });
    const rows = await db.select().from(planReview);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.expertId).toBe(a.id);
  });
});

describe('anonymity (K-19)', () => {
  /** Every key path of a JSON value, array indexes folded to `[]`. */
  function keyPaths(value: unknown, prefix = ''): string[] {
    if (Array.isArray(value)) return value.flatMap((v) => keyPaths(v, `${prefix}[]`));
    if (typeof value === 'object' && value !== null) {
      return Object.entries(value).flatMap(([k, v]) => [`${prefix}.${k}`, ...keyPaths(v, `${prefix}.${k}`)]);
    }
    return [];
  }

  it('never carries a name, email, birth date or user id of the plan owner, in the list or the detail', async () => {
    const owner = await signUp('user');
    const expert = await signUp('expert');
    const planId = await seedPlan(owner.id, { status: 'active' });
    await agent.put(`${BASE}/${planId}/decision`).set('Cookie', expert.cookie).send({ decision: 'suitable' });
    const list = await agent.get(BASE).set('Cookie', expert.cookie);
    const detail = await agent.get(`${BASE}/${planId}`).set('Cookie', expert.cookie);
    expect(listResponse.parse(list.body)).toBeTruthy();
    expect(planResponse.parse(detail.body)).toBeTruthy();

    const text = JSON.stringify([list.body, detail.body]);
    for (const secret of ['example.com', '1990-05-20', 'firstName', 'lastName', 'email', 'birthDate', 'userId']) {
      expect(text).not.toContain(secret);
    }
    // Key snapshot: a new key must be added here on purpose
    expect([...new Set(keyPaths(list.body))].sort()).toMatchInlineSnapshot(`
      [
        ".items",
        ".items[].createdAt",
        ".items[].latestDecision",
        ".items[].latestDecision.decidedAt",
        ".items[].latestDecision.decision",
        ".items[].planId",
        ".items[].progress",
        ".items[].progress.done",
        ".items[].progress.percent",
        ".items[].progress.total",
        ".items[].regions",
        ".items[].status",
        ".items[].userCode",
        ".page",
        ".pageSize",
        ".summary",
        ".summary.notSuitable",
        ".summary.total",
        ".summary.unreviewed",
        ".total",
      ]
    `);
    expect([...new Set(keyPaths(detail.body))].sort()).toMatchInlineSnapshot(`
      [
        ".createdAt",
        ".decisions",
        ".decisions[].decidedAt",
        ".decisions[].decision",
        ".decisions[].expert",
        ".decisions[].expert.displayName",
        ".decisions[].mine",
        ".decisions[].note",
        ".endDate",
        ".lastMarkedAt",
        ".planId",
        ".progress",
        ".progress.done",
        ".progress.percent",
        ".progress.total",
        ".regions",
        ".startDate",
        ".status",
        ".survey",
        ".survey.activityLevel",
        ".survey.age",
        ".survey.chronicConditions",
        ".survey.chronicConditions[].key",
        ".survey.chronicConditions[].label",
        ".survey.heightCm",
        ".survey.painRegions",
        ".survey.recentSurgery",
        ".survey.redFlags",
        ".survey.savedAt",
        ".survey.traumaHistory",
        ".survey.weightKg",
        ".suspension",
        ".userCode",
        ".weeks",
        ".weeks[].days",
        ".weeks[].days[].date",
        ".weeks[].days[].day",
        ".weeks[].days[].items",
        ".weeks[].days[].items[].difficulty",
        ".weeks[].days[].items[].done",
        ".weeks[].days[].items[].durationSeconds",
        ".weeks[].days[].items[].exercise",
        ".weeks[].days[].items[].exercise.id",
        ".weeks[].days[].items[].exercise.name",
        ".weeks[].days[].items[].exercise.version",
        ".weeks[].days[].items[].locked",
        ".weeks[].days[].items[].markedAt",
        ".weeks[].days[].items[].note",
        ".weeks[].days[].items[].pain",
        ".weeks[].days[].items[].planExerciseId",
        ".weeks[].days[].items[].reps",
        ".weeks[].days[].items[].sets",
        ".weeks[].week",
      ]
    `);
    expect(detail.body.userCode).toBe(`K-${String(owner.id).padStart(4, '0')}`);
    expect(detail.body.survey.age).toBe(35);
  });
});

describe('list: filters, paging, sorting', () => {
  async function seedThree() {
    const u1 = await signUp('user');
    const u2 = await signUp('user');
    const u3 = await signUp('user');
    const expert = await signUp('expert');
    const p1 = await seedPlan(u1.id, { status: 'active', createdAt: new Date('2027-03-01T08:00:00Z'), regions: ['neck', 'knee'] });
    const p2 = await seedPlan(u2.id, { status: 'suspended', createdAt: new Date('2027-03-02T08:00:00Z'), regions: ['shoulder'] });
    const p3 = await seedPlan(u3.id, { status: 'pending_approval', createdAt: new Date('2027-03-03T08:00:00Z') });
    return { u1, u2, u3, expert, p1, p2, p3 };
  }
  const idsOf = (res: { body: { items: { planId: number }[] } }) => res.body.items.map((i) => i.planId);

  it('lists newest first by default and sorts by user code', async () => {
    const { expert, p1, p2, p3 } = await seedThree();
    expect(idsOf(await agent.get(BASE).set('Cookie', expert.cookie))).toEqual([p3, p2, p1]);
    expect(idsOf(await agent.get(`${BASE}?order=asc`).set('Cookie', expert.cookie))).toEqual([p1, p2, p3]);
    expect(idsOf(await agent.get(`${BASE}?sort=userCode&order=desc`).set('Cookie', expert.cookie))).toEqual([p3, p2, p1]);
    expect(idsOf(await agent.get(`${BASE}?sort=userCode&order=asc`).set('Cookie', expert.cookie))).toEqual([p1, p2, p3]);
  });

  it('filters by region, status and user code', async () => {
    const { expert, u2, p1, p2 } = await seedThree();
    expect(idsOf(await agent.get(`${BASE}?region=knee`).set('Cookie', expert.cookie))).toEqual([p1]);
    expect(idsOf(await agent.get(`${BASE}?status=suspended`).set('Cookie', expert.cookie))).toEqual([p2]);
    expect(idsOf(await agent.get(`${BASE}?q=K-${String(u2.id).padStart(4, '0')}`).set('Cookie', expert.cookie))).toEqual([p2]);
    expect(idsOf(await agent.get(`${BASE}?q=${u2.id}`).set('Cookie', expert.cookie))).toEqual([p2]);
    expect(idsOf(await agent.get(`${BASE}?q=k${u2.id}`).set('Cookie', expert.cookie))).toEqual([p2]);
    expect(idsOf(await agent.get(`${BASE}?q=K-${String(u2.id).padStart(5, '0')}`).set('Cookie', expert.cookie))).toEqual([p2]);
    expect(idsOf(await agent.get(`${BASE}?q=zzz`).set('Cookie', expert.cookie))).toEqual([]);
    expect((await agent.get(`${BASE}?q=${'1'.repeat(11)}`).set('Cookie', expert.cookie)).status).toBe(400);
  });

  it('filters by the latest decision of any expert and counts the summary over every plan', async () => {
    const { expert, p1, p2, p3 } = await seedThree();
    const other = await signUp('expert');
    await agent.put(`${BASE}/${p1}/decision`).set('Cookie', expert.cookie).send({ decision: 'suitable' });
    clock = new Date('2027-03-21T10:00:00Z');
    // The second expert's newer decision is the latest one of p1
    await agent.put(`${BASE}/${p1}/decision`).set('Cookie', other.cookie).send({ decision: 'not_suitable' });
    await agent.put(`${BASE}/${p2}/decision`).set('Cookie', expert.cookie).send({ decision: 'suitable' });

    const get = (q: string) => agent.get(`${BASE}?${q}`).set('Cookie', expert.cookie);
    expect(idsOf(await get('review=unreviewed'))).toEqual([p3]);
    expect(idsOf(await get('review=not_suitable'))).toEqual([p1]);
    expect(idsOf(await get('review=suitable'))).toEqual([p2]);
    expect(idsOf(await get('review=all'))).toEqual([p3, p2, p1]);

    const filtered = await get('review=unreviewed');
    expect(filtered.body.summary).toEqual({ total: 3, unreviewed: 1, notSuitable: 1 });
    expect(filtered.body.total).toBe(1);
    const item = (await get('')).body.items.find((i: { planId: number }) => i.planId === p1) as { latestDecision: unknown };
    expect(item.latestDecision).toEqual({ decision: 'not_suitable', decidedAt: '2027-03-21T10:00:00.000Z' });
  });

  it('pages the list and rejects bad paging', async () => {
    const { expert, p1, p2 } = await seedThree();
    const page2 = await agent.get(`${BASE}?pageSize=2&page=2`).set('Cookie', expert.cookie);
    expect(idsOf(page2)).toEqual([p1]);
    expect(page2.body).toMatchObject({ page: 2, pageSize: 2, total: 3 });
    expect(idsOf(await agent.get(`${BASE}?pageSize=2`).set('Cookie', expert.cookie))).toHaveLength(2);
    expect(p2).toBeGreaterThan(0);
    for (const bad of ['page=0', 'pageSize=51', 'sort=email', 'review=maybe', 'region=elbow']) {
      expect((await agent.get(`${BASE}?${bad}`).set('Cookie', expert.cookie)).status).toBe(400);
    }
  });

  it('shows no progress before the plan starts and counts only unlocked items afterwards (K-17)', async () => {
    const owner = await signUp('user');
    const expert = await signUp('expert');
    const pending = await seedPlan(owner.id, { status: 'pending_approval' });
    const owner2 = await signUp('user');
    const active = await seedPlan(owner2.id, { status: 'active' });
    const owner3 = await signUp('user');
    const locked = await seedPlan(owner3.id, { status: 'active', approvalRemoved: true });
    const res = await agent.get(BASE).set('Cookie', expert.cookie);
    const byId = new Map(res.body.items.map((i: { planId: number }) => [i.planId, i]));
    expect(byId.get(pending)).toMatchObject({ progress: null });
    expect(byId.get(active)).toMatchObject({ progress: { done: 0, total: 1, percent: 0 } });
    expect(byId.get(locked)).toMatchObject({ progress: { done: 0, total: 0, percent: 0 } });
  });
});

describe('detail', () => {
  it('answers 404 for an unknown plan and 400 for a bad id', async () => {
    const expert = await signUp('expert');
    expect((await agent.get(`${BASE}/99999`).set('Cookie', expert.cookie)).body.code).toBe('ERR_NOT_FOUND');
    expect((await agent.get(`${BASE}/abc`).set('Cookie', expert.cookie)).status).toBe(400);
  });

  it('shows the survey the plan was built from, not a newer one, and no dates before approval', async () => {
    const owner = await signUp('user');
    const expert = await signUp('expert');
    const planId = await seedPlan(owner.id);
    await seedSurvey(owner.id, { age: 60, createdAt: new Date('2027-03-25T00:00:00Z') });
    const res = await agent.get(`${BASE}/${planId}`).set('Cookie', expert.cookie);
    expect(res.status).toBe(200);
    expect(res.body.survey.age).toBe(35);
    expect(res.body.survey.chronicConditions).toEqual([{ key: 'diabetes', label: 'Diyabet' }]);
    expect(res.body).toMatchObject({ status: 'pending_approval', startDate: null, endDate: null, progress: null, suspension: null });
    expect(res.body.weeks).toHaveLength(4);
    expect(res.body.weeks[0].days[0].date).toBeNull();
    expect(res.body.weeks[0].days[0].items).toHaveLength(1);
  });

  it('gives dates from the start date once the plan started', async () => {
    const owner = await signUp('user');
    const expert = await signUp('expert');
    const planId = await seedPlan(owner.id, { status: 'active', startDate: '2027-03-20' });
    const res = await agent.get(`${BASE}/${planId}`).set('Cookie', expert.cookie);
    expect(res.body.weeks[0].days[0].date).toBe('2027-03-20');
    expect(res.body.weeks[3].days[6].date).toBe('2027-04-16');
  });
});
