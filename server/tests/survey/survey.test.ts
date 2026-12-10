import type { Express } from 'express';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createSurveyRouter } from '../../src/survey/router.js';
import { clinicalListItem } from '../../src/db/schema/clinical-list-item.js';
import { healthSurvey } from '../../src/db/schema/survey.js';
import { user } from '../../src/db/schema/user.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { SESSION_COOKIE, signSession } from '../../src/auth/session.js';
import { bodyOf, FIXED_NOW, resetAuthTables } from '../helpers/auth-app.js';
import { buildTestApp } from '../helpers/test-app.js';
import { clearTables, closeTestDb, db } from '../helpers/test-db.js';
import { eq } from 'drizzle-orm';

// KAPSAM § 4.4 K-3 (survey field rules) and § 4.3 K-2 (own data only), § 4.7 K-26 (no health data in logs).

// A test moves `clock.now`; beforeEach puts it back
const clock = { now: FIXED_NOW };

const harness = buildTestApp({
  routes: (app: Express) => {
    const deps = { now: () => clock.now };
    mountRouter(app, '/api', createSurveyRouter(deps));
  },
});
const { agent } = harness;

interface SurveyAnswer {
  id: number;
  heightCm: number;
  chronicConditions: string[];
  redFlags: string[];
}

/** The `survey` of a response (supertest types a body as `any`). */
function surveyOf(res: { body: unknown }): SurveyAnswer {
  return (res.body as { survey: SurveyAnswer }).survey;
}

const valid = {
  heightCm: 170,
  weightKg: 72.5,
  activityLevel: 'medium',
  painRegions: ['lower_back', 'knee'],
  chronicConditions: ['diabetes'],
  redFlags: [],
  recentSurgery: false,
  traumaHistory: false,
};

async function reset() {
  await clearTables(healthSurvey, clinicalListItem);
  await resetAuthTables();
}

async function seedLists() {
  const base = { status: 'approved' as const, createdAt: FIXED_NOW };
  await db.insert(clinicalListItem).values([
    { kind: 'chronic_condition', itemKey: 'hypertension', label: 'Hipertansiyon', sortOrder: 2, ...base },
    { kind: 'chronic_condition', itemKey: 'diabetes', label: 'Diyabet', sortOrder: 1, ...base },
    { kind: 'red_flag', itemKey: 'night_pain', label: 'Gece ağrısı', sortOrder: 1, ...base },
  ]);
}

let counter = 0;
async function signUp(role: 'user' | 'expert' | 'admin' = 'user', birthDate = '1990-05-20') {
  counter += 1;
  const [created] = await db
    .insert(user)
    .values({
      firstName: 'Test',
      lastName: 'User',
      birthDate,
      email: `u${counter}@example.com`,
      passwordHash: 'x',
      role,
      createdAt: FIXED_NOW,
      updatedAt: FIXED_NOW,
    })
    .$returningId();
  const id = created!.id;
  return { cookie: `${SESSION_COOKIE}=${signSession({ userId: id, sessionVersion: 0 })}`, id };
}

beforeAll(reset);
beforeEach(async () => {
  clock.now = FIXED_NOW;
  await reset();
  await seedLists();
});
afterAll(async () => {
  await reset();
  await closeTestDb();
});

describe('K-2 access', () => {
  it('signed-out requests get ERR_UNAUTHENTICATED', async () => {
    for (const res of [
      await agent.get('/api/survey/options'),
      await agent.get('/api/surveys/current'),
      await agent.post('/api/surveys').send(valid),
    ]) {
      expect(res.status).toBe(401);
      expect(bodyOf(res).code).toBe('ERR_UNAUTHENTICATED');
    }
  });

  it('expert and admin get ERR_FORBIDDEN on every route', async () => {
    for (const role of ['expert', 'admin'] as const) {
      const { cookie } = await signUp(role);
      for (const res of [
        await agent.get('/api/survey/options').set('Cookie', cookie),
        await agent.get('/api/surveys/current').set('Cookie', cookie),
        await agent.post('/api/surveys').set('Cookie', cookie).send(valid),
      ]) {
        expect(res.status).toBe(403);
        expect(bodyOf(res).code).toBe('ERR_FORBIDDEN');
      }
    }
    expect(await db.select().from(healthSurvey)).toHaveLength(0);
  });

  it('never returns another user survey, and a userId in the body is ignored', async () => {
    const a = await signUp();
    const b = await signUp();
    const saved = await agent.post('/api/surveys').set('Cookie', a.cookie).send({ ...valid, userId: b.id });
    expect(saved.status).toBe(201);

    const forB = await agent.get('/api/surveys/current').set('Cookie', b.cookie);
    expect(surveyOf(forB)).toBeNull();
    const forA = await agent.get('/api/surveys/current').set('Cookie', a.cookie);
    expect(surveyOf(forA).id).toBe(surveyOf(saved).id);
    const [row] = await db.select().from(healthSurvey);
    expect(row!.userId).toBe(a.id);
  });
});

describe('options', () => {
  it('returns both lists as {key, label} in list order', async () => {
    const { cookie } = await signUp();
    const res = await agent.get('/api/survey/options').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      chronicConditions: [
        { key: 'diabetes', label: 'Diyabet' },
        { key: 'hypertension', label: 'Hipertansiyon' },
      ],
      redFlags: [{ key: 'night_pain', label: 'Gece ağrısı' }],
    });
  });
});

describe('current survey and new rows', () => {
  it('gives the age from the birth date and survey null before the first survey', async () => {
    const { cookie } = await signUp('user', '1990-05-20');
    const res = await agent.get('/api/surveys/current').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ age: 36, survey: null });
  });

  it('every POST is a new row, stores the age, and current is the newest', async () => {
    const { cookie, id } = await signUp();
    const first = await agent.post('/api/surveys').set('Cookie', cookie).send(valid);
    expect(first.status).toBe(201);
    expect(surveyOf(first)).toMatchObject({ heightCm: 170, weightKg: 72.5, redFlags: [], chronicConditions: ['diabetes'] });
    expect(surveyOf(first)).not.toHaveProperty('userId');

    const second = await agent.post('/api/surveys').set('Cookie', cookie).send({ ...valid, heightCm: 171, redFlags: ['night_pain'] });
    expect(second.status).toBe(201);
    expect(surveyOf(second).id).not.toBe(surveyOf(first).id);

    const rows = await db.select().from(healthSurvey).where(eq(healthSurvey.userId, id));
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.age === 36)).toBe(true);

    const current = await agent.get('/api/surveys/current').set('Cookie', cookie);
    expect(surveyOf(current).id).toBe(surveyOf(second).id);
    expect(surveyOf(current).heightCm).toBe(171);
  });
});

describe('age', () => {
  it('uses the Istanbul day: 21:30 UTC on 19 May is already 20 May, the birthday', async () => {
    const { cookie } = await signUp('user', '1990-05-20');
    clock.now = new Date('2027-05-19T21:30:00Z');
    const current = await agent.get('/api/surveys/current').set('Cookie', cookie);
    expect((current.body as { age: number }).age).toBe(37);
    const saved = await agent.post('/api/surveys').set('Cookie', cookie).send(valid);
    expect(saved.status).toBe(201);
    const [row] = await db.select().from(healthSurvey);
    expect(row!.age).toBe(37);
    clock.now = new Date('2027-05-19T20:30:00Z');
    const before = await agent.get('/api/surveys/current').set('Cookie', cookie);
    expect((before.body as { age: number }).age).toBe(36);
  });

  it('ignores an age in the body: the row gets the computed age', async () => {
    const { cookie } = await signUp('user', '1990-05-20');
    const res = await agent.post('/api/surveys').set('Cookie', cookie).send({ ...valid, age: 99 });
    expect(res.status).toBe(201);
    const [row] = await db.select().from(healthSurvey);
    expect(row!.age).toBe(36);
  });
});

describe('K-3 field rules', () => {
  async function post(body: Record<string, unknown>) {
    const { cookie } = await signUp();
    const res = await agent.post('/api/surveys').set('Cookie', cookie).send(body);
    return res;
  }

  async function expectRejected(body: Record<string, unknown>, path: string, kind?: string) {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(bodyOf(res).code).toBe('ERR_INVALID_INPUT');
    expect(Object.keys(bodyOf(res).fields)).toContain(path);
    if (kind) expect(bodyOf(res).fields[path]).toBe(kind);
    expect(await db.select().from(healthSurvey)).toHaveLength(0);
  }

  function without(field: string) {
    const copy: Record<string, unknown> = { ...valid };
    delete copy[field];
    return copy;
  }

  it.each(Object.keys(valid))('missing %s is reported as required', async (field) => {
    await expectRejected(without(field), field, 'required');
  });

  it.each([
    [{ heightCm: 99 }, 'heightCm'],
    [{ heightCm: 251 }, 'heightCm'],
    [{ heightCm: 170.5 }, 'heightCm'],
    [{ heightCm: '170' }, 'heightCm'],
    [{ weightKg: 29.9 }, 'weightKg'],
    [{ weightKg: 300.1 }, 'weightKg'],
    [{ weightKg: 72.55 }, 'weightKg'],
    [{ weightKg: '72.5' }, 'weightKg'],
    [{ activityLevel: 'extreme' }, 'activityLevel'],
    [{ painRegions: [] }, 'painRegions'],
    [{ painRegions: ['lower_back', 'elbow'] }, 'painRegions.1'],
    [{ painRegions: ['neck', 'neck'] }, 'painRegions'],
    [{ chronicConditions: ['none'] }, 'chronicConditions.0'],
    [{ chronicConditions: ['diabetes', 'unknown_thing'] }, 'chronicConditions.1'],
    [{ redFlags: ['diabetes'] }, 'redFlags.0'],
    [{ redFlags: ['none'] }, 'redFlags.0'],
    [{ recentSurgery: 'yes' }, 'recentSurgery'],
    [{ traumaHistory: null }, 'traumaHistory'],
  ])('rejects %j', async (patch, path) => {
    await expectRejected({ ...valid, ...patch }, path);
  });

  it('accepts the boundaries and one decimal', async () => {
    for (const patch of [
      { heightCm: 100, weightKg: 30 },
      { heightCm: 250, weightKg: 300 },
      { weightKg: 72.3 },
      { weightKg: 1.1 * 30 },
    ]) {
      const res = await post({ ...valid, ...patch });
      expect(res.status).toBe(201);
    }
  });

  it('"none" is an empty array and is stored as one', async () => {
    const res = await post({ ...valid, chronicConditions: [], redFlags: [] });
    expect(res.status).toBe(201);
    expect(surveyOf(res).chronicConditions).toEqual([]);
    expect(surveyOf(res).redFlags).toEqual([]);
  });
});

describe('K-26 no health data in logs', () => {
  it('a rejected survey leaves no answer in the log lines or the error log', async () => {
    const { cookie } = await signUp();
    harness.logLines.length = 0;
    harness.errorLogEntries.length = 0;
    await agent.post('/api/surveys').set('Cookie', cookie).send({ ...valid, redFlags: ['secret_symptom_xyz'] });
    const everything = JSON.stringify([harness.logLines, harness.errorLogEntries]);
    expect(everything).not.toContain('secret_symptom_xyz');
    expect(everything).not.toContain('72.5');
  });
});
