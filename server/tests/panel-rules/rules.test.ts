/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call -- supertest bodies are untyped JSON */
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { signSession } from '../../src/auth/session.js';
import { readClinicalRules } from '../../src/clinical-data/index.js';
import { clinicalListItem } from '../../src/db/schema/clinical-list-item.js';
import { clinicalRule } from '../../src/db/schema/clinical-rule.js';
import { user, type UserRole } from '../../src/db/schema/user.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { examples, ruleResponse, listResponse } from '../../src/panel-rules/contract.js';
import { createPanelRulesRouter } from '../../src/panel-rules/router.js';
import { exercisePlan } from '../../src/db/schema/plan.js';
import { buildPlanApp, resetPlanTables, seedClinicalData, seedExercise, seedSurvey, signUp, spyProvider } from '../plan/helpers.js';
import { buildTestApp } from '../helpers/test-app.js';
import { clearTables, closeTestDb, db } from '../helpers/test-db.js';

// KAPSAM K-18 (version in force: newest approved, else newest draft; type fixed; no delete), K-16 (approval by an
// expert only with approver and time; version conflict), K-2 (no approved/version from a body), § 6 limits.

const NOW = new Date('2027-03-15T10:00:00Z');
const app = buildTestApp({ routes: (a) => mountRouter(a, '/api/panel/rules', createPanelRulesRouter({ now: () => NOW })) });
const agent = app.agent;
const BASE = '/api/panel/rules';

async function clearAll(): Promise<void> {
  await clearTables(clinicalRule, clinicalListItem, user);
}

beforeEach(async () => {
  await clearAll();
  await db.insert(clinicalListItem).values([
    { kind: 'chronic_condition', itemKey: 'osteoporosis', label: 'Kemik erimesi', sortOrder: 1, createdAt: NOW },
    { kind: 'red_flag', itemKey: 'night_pain', label: 'Geceleri geçmeyen ağrı', sortOrder: 1, createdAt: NOW },
  ]);
});
afterAll(async () => {
  await clearAll();
  await closeTestDb();
});

let seq = 0;
async function account(role: UserRole, firstName: string = role) {
  seq += 1;
  const [created] = await db
    .insert(user)
    .values({ firstName, lastName: 'Test', birthDate: '1980-01-01', email: `${role}${seq}@example.com`, passwordHash: 'x', role, createdAt: NOW, updatedAt: NOW })
    .$returningId();
  return { id: created!.id, cookie: `fp_session=${signSession({ userId: created!.id, sessionVersion: 0 })}` };
}

async function seedThreshold(status: 'draft' | 'approved' = 'draft') {
  await db.insert(clinicalRule).values({
    ruleKey: 'threshold.default', type: 'threshold', description: 'Eşik', condition: {},
    constraint: { painThreshold: 7, difficultyThreshold: 9 }, version: 1, status, createdAt: NOW,
  });
}
async function seedRedFlag() {
  await db.insert(clinicalRule).values({
    ruleKey: 'red_flag.night_pain', type: 'red_flag', description: 'Geceleri geçmeyen ağrı', condition: { symptom: 'night_pain' },
    constraint: {}, version: 1, status: 'draft', createdAt: NOW,
  });
}

const thresholdEdit = (patch: Record<string, unknown> = {}) => ({ ...examples.updateThresholdBody, baseVersion: 1, ...patch });
const createBody = (patch: Record<string, unknown> = {}) => ({ ...examples.createBody, ...patch });

describe('access', () => {
  it('needs a session and refuses the user role', async () => {
    expect((await agent.get(BASE)).status).toBe(401);
    const u = await account('user');
    const res = await agent.get(BASE).set('Cookie', u.cookie);
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ code: 'ERR_FORBIDDEN' });
  });

  it('K-16: an admin reads and edits but cannot approve', async () => {
    await seedThreshold();
    const admin = await account('admin');
    expect((await agent.get(BASE).set('Cookie', admin.cookie)).status).toBe(200);
    expect((await agent.put(`${BASE}/threshold.default`).set('Cookie', admin.cookie).send(thresholdEdit())).status).toBe(200);
    const res = await agent.post(`${BASE}/threshold.default/approve`).set('Cookie', admin.cookie).send({ baseVersion: 2 });
    expect(res.status).toBe(403);
    const [row] = await db.select().from(clinicalRule).where(and(eq(clinicalRule.ruleKey, 'threshold.default'), eq(clinicalRule.version, 2)));
    expect(row!.status).toBe('draft');
  });

  it('K-18: no delete route exists', async () => {
    await seedThreshold();
    const expert = await account('expert');
    for (const path of [BASE, `${BASE}/threshold.default`]) {
      const res = await agent.delete(path).set('Cookie', expert.cookie);
      expect([404, 405]).toContain(res.status);
    }
    expect(await db.select().from(clinicalRule)).toHaveLength(1);
  });
});

describe('create', () => {
  it('K-18: makes an intensity limit at version 1, a draft with creator, no approver, and used at once', async () => {
    const expert = await account('expert', 'Elif');
    const res = await agent.post(BASE).set('Cookie', expert.cookie).send(createBody({ appliesTo: { kind: 'chronic_condition', key: 'osteoporosis' }, limits: { maxSets: 2 } }));
    expect(res.status).toBe(201);
    expect(ruleResponse.parse(res.body)).toEqual(res.body);
    expect(res.body).toMatchObject({
      type: 'intensity_limit', version: 1, approved: false, approvedBy: null, approvedAt: null,
      savedBy: { displayName: 'Elif Test' }, savedAt: NOW.toISOString(),
      values: { appliesTo: { kind: 'chronic_condition', key: 'osteoporosis', label: 'Kemik erimesi' }, limits: { maxSets: 2, maxReps: null, maxDurationSeconds: null } },
      inForce: { version: 1, isDraft: true },
    });
    expect(res.body.ruleKey).toMatch(/^intensity_limit\./);
    const rules = await readClinicalRules(db);
    expect(rules).toHaveLength(1);
    expect(rules[0]!.constraint).toEqual({ setsMax: 2 });
    expect(rules[0]!.condition).toEqual({ condition: 'osteoporosis' });
  });

  it('K-18: only an intensity limit can be created', async () => {
    const expert = await account('expert');
    for (const type of ['threshold', 'red_flag']) {
      const res = await agent.post(BASE).set('Cookie', expert.cookie).send(createBody({ type }));
      expect(res.status).toBe(400);
      expect(res.body.fields).toHaveProperty('type');
    }
  });

  it('§ 6 limits: description, key, at least one limit, whole numbers', async () => {
    const expert = await account('expert');
    const post = (patch: Record<string, unknown>) => agent.post(BASE).set('Cookie', expert.cookie).send(createBody(patch));
    expect((await post({ description: ' ' })).body.fields).toHaveProperty('description');
    expect((await post({ description: 'a'.repeat(501) })).body.fields).toHaveProperty('description');
    expect((await post({ limits: {} })).body.fields).toHaveProperty('limits');
    expect((await post({ limits: { maxSets: 0 } })).body.fields).toHaveProperty('limits.maxSets');
    expect((await post({ limits: { maxReps: 1.5 } })).body.fields).toHaveProperty('limits.maxReps');
    expect((await post({ appliesTo: { kind: 'region', key: 'elbow' } })).body.fields).toHaveProperty('appliesTo.key');
    const unknownCondition = await post({ appliesTo: { kind: 'chronic_condition', key: 'nope' } });
    expect(unknownCondition.status).toBe(400);
    expect(unknownCondition.body.fields).toEqual({ 'appliesTo.key': 'invalid' });
    expect(await db.select().from(clinicalRule)).toHaveLength(0);
  });

  it('K-2: approved, version and approver in the body are ignored', async () => {
    const expert = await account('expert');
    const res = await agent.post(BASE).set('Cookie', expert.cookie).send(createBody({ approved: true, status: 'approved', version: 9, approvedBy: expert.id, ruleKey: 'threshold.default' }));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ version: 1, approved: false, approvedBy: null });
    expect(res.body.ruleKey).not.toBe('threshold.default');
  });
});

describe('edit and version conflict', () => {
  it('K-16: an edit saves the next version as a draft; the old version stays', async () => {
    await seedThreshold('approved');
    const expert = await account('expert');
    const res = await agent.put(`${BASE}/threshold.default`).set('Cookie', expert.cookie).send(thresholdEdit({ painThreshold: 5, difficultyThreshold: 6 }));
    expect(res.status).toBe(200);
    expect(ruleResponse.parse(res.body)).toEqual(res.body);
    expect(res.body).toMatchObject({
      version: 2, approved: false, approvedBy: null, values: { painThreshold: 5, difficultyThreshold: 6 },
      inForce: { version: 1, isDraft: false, values: { painThreshold: 7, difficultyThreshold: 9 } },
    });
    const rows = await db.select().from(clinicalRule).where(eq(clinicalRule.ruleKey, 'threshold.default'));
    expect(rows.map((r) => [r.version, r.status])).toEqual([[1, 'approved'], [2, 'draft']]);
  });

  it('K-16: a stale baseVersion is ERR_VERSION_CONFLICT with the current version and saves nothing', async () => {
    await seedThreshold();
    const first = await account('expert', 'Deniz');
    const second = await account('expert');
    await agent.put(`${BASE}/threshold.default`).set('Cookie', first.cookie).send(thresholdEdit());
    const res = await agent.put(`${BASE}/threshold.default`).set('Cookie', second.cookie).send(thresholdEdit());
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      code: 'ERR_VERSION_CONFLICT',
      conflict: { currentVersion: 2, savedBy: { displayName: 'Deniz Test' }, savedAt: NOW.toISOString() },
    });
    expect(await db.select().from(clinicalRule)).toHaveLength(2);
    // "Yine de kaydet": the same body at the current version saves the next one
    const again = await agent.put(`${BASE}/threshold.default`).set('Cookie', second.cookie).send(thresholdEdit({ baseVersion: 2 }));
    expect(again.status).toBe(200);
    expect(again.body.version).toBe(3);
  });

  it('K-18: the type never changes', async () => {
    await seedThreshold();
    const expert = await account('expert');
    const res = await agent
      .put(`${BASE}/threshold.default`)
      .set('Cookie', expert.cookie)
      .send({ ...createBody(), baseVersion: 1 });
    expect(res.status).toBe(400);
    expect(res.body.fields).toEqual({ type: 'invalid' });
    expect(await db.select().from(clinicalRule)).toHaveLength(1);
  });

  it('a red-flag rule keeps its symptom; a different one is refused', async () => {
    await seedRedFlag();
    const expert = await account('expert');
    const put = (symptom: string, description = 'Yeni') =>
      agent.put(`${BASE}/red_flag.night_pain`).set('Cookie', expert.cookie).send({ type: 'red_flag', description, symptom, baseVersion: 1 });
    const bad = await put('groin_numbness');
    expect(bad.status).toBe(400);
    expect(bad.body.fields).toEqual({ symptom: 'invalid' });
    const ok = await put('night_pain');
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ version: 2, values: { symptom: { key: 'night_pain', label: 'Geceleri geçmeyen ağrı' } } });
  });

  it('threshold values are whole numbers 0-10; description at most 500', async () => {
    await seedThreshold();
    const expert = await account('expert');
    const put = (patch: Record<string, unknown>) => agent.put(`${BASE}/threshold.default`).set('Cookie', expert.cookie).send(thresholdEdit(patch));
    expect((await put({ painThreshold: 11 })).body.fields).toHaveProperty('painThreshold');
    expect((await put({ difficultyThreshold: -1 })).body.fields).toHaveProperty('difficultyThreshold');
    expect((await put({ painThreshold: 5.5 })).body.fields).toHaveProperty('painThreshold');
    expect((await put({ description: 'x'.repeat(501) })).body.fields).toHaveProperty('description');
    expect((await put({ painThreshold: 0, difficultyThreshold: 10 })).status).toBe(200);
  });

  it('K-2: approved and version in an edit body are never stored', async () => {
    await seedThreshold();
    const expert = await account('expert');
    const res = await agent.put(`${BASE}/threshold.default`).set('Cookie', expert.cookie).send(thresholdEdit({ approved: true, status: 'approved', version: 50, approvedBy: expert.id }));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ version: 2, approved: false, approvedBy: null });
  });

  it('is 404 for an unknown rule', async () => {
    const expert = await account('expert');
    expect((await agent.put(`${BASE}/threshold.nope`).set('Cookie', expert.cookie).send(thresholdEdit())).status).toBe(404);
    expect((await agent.get(`${BASE}/threshold.nope`).set('Cookie', expert.cookie)).status).toBe(404);
  });
});

describe('approve', () => {
  it('K-16: an expert approves the newest version; approver and time are stored and it is in force', async () => {
    await seedThreshold('approved');
    const expert = await account('expert', 'Elif');
    await agent.put(`${BASE}/threshold.default`).set('Cookie', expert.cookie).send(thresholdEdit({ painThreshold: 5 }));
    const res = await agent.post(`${BASE}/threshold.default/approve`).set('Cookie', expert.cookie).send({ baseVersion: 2 });
    expect(res.status).toBe(200);
    expect(ruleResponse.parse(res.body)).toEqual(res.body);
    expect(res.body).toMatchObject({
      version: 2, approved: true, approvedBy: { displayName: 'Elif Test' }, approvedAt: NOW.toISOString(),
      inForce: { version: 2, isDraft: false },
    });
    const [rule] = await readClinicalRules(db);
    expect(rule!.version).toBe(2);
    const [row] = await db.select().from(clinicalRule).where(and(eq(clinicalRule.ruleKey, 'threshold.default'), eq(clinicalRule.version, 2)));
    expect(row!.approvedBy).toBe(expert.id);
  });

  it('K-16: a newer unseen version is a conflict and nothing is approved', async () => {
    await seedThreshold();
    const expert = await account('expert');
    await agent.put(`${BASE}/threshold.default`).set('Cookie', expert.cookie).send(thresholdEdit());
    const res = await agent.post(`${BASE}/threshold.default/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ERR_VERSION_CONFLICT');
    expect(res.body.conflict.currentVersion).toBe(2);
    expect((await db.select().from(clinicalRule)).filter((r) => r.status === 'approved')).toHaveLength(0);
  });

  it('refuses an already approved newest version with ERR_INVALID_STATE', async () => {
    await seedThreshold('approved');
    const expert = await account('expert');
    const res = await agent.post(`${BASE}/threshold.default/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ code: 'ERR_INVALID_STATE' });
  });

  it('K-2: the approver comes from the session, never from the body', async () => {
    await seedThreshold();
    const expert = await account('expert');
    const other = await account('expert');
    await agent.post(`${BASE}/threshold.default/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1, approvedBy: other.id, approvedAt: '2000-01-01T00:00:00.000Z' });
    const [row] = await db.select().from(clinicalRule);
    expect(row!.approvedBy).toBe(expert.id);
    expect(row!.approvedAt!.toISOString()).toBe(NOW.toISOString());
  });
});

describe('K-18 version in force', () => {
  it('an approved version stays in force while a newer draft waits; the newest draft is used when none is approved', async () => {
    await seedThreshold('approved');
    const expert = await account('expert');
    await agent.put(`${BASE}/threshold.default`).set('Cookie', expert.cookie).send(thresholdEdit({ painThreshold: 3 }));
    let rules = await readClinicalRules(db);
    expect(rules.map((r) => [r.version, r.constraint])).toEqual([[1, { painThreshold: 7, difficultyThreshold: 9 }]]);

    await seedRedFlag();
    await agent.put(`${BASE}/red_flag.night_pain`).set('Cookie', expert.cookie).send({ type: 'red_flag', description: 'Yeni', symptom: 'night_pain', baseVersion: 1 });
    rules = await readClinicalRules(db);
    expect(rules.find((r) => r.type === 'red_flag')!.version).toBe(2);
  });

  it('a plan request uses the rule in force, not a newer draft', async () => {
    await resetPlanTables();
    await seedClinicalData();
    await db.insert(clinicalRule).values({
      ruleKey: 'red_flag.night_pain', type: 'red_flag', description: 'draft', condition: { symptom: 'night_pain' },
      constraint: {}, version: 2, status: 'draft', createdAt: NOW,
    });
    await seedExercise();
    const { provider } = spyProvider();
    const { agent: planAgent } = buildPlanApp({ ai: provider });
    const { id, cookie } = await signUp();
    await seedSurvey(id);
    expect((await planAgent.post('/api/plans').set('Cookie', cookie)).status).toBe(201);
    const [plan] = await db.select().from(exercisePlan);
    expect(plan!.ruleVersion).toBe(1);
    await resetPlanTables();
  });

  it('GET detail: a pending change shows the version in force beside it; ?version opens an older one', async () => {
    await seedThreshold('approved');
    const expert = await account('expert');
    await agent.put(`${BASE}/threshold.default`).set('Cookie', expert.cookie).send(thresholdEdit({ painThreshold: 3 }));
    const newest = await agent.get(`${BASE}/threshold.default`).set('Cookie', expert.cookie);
    expect(newest.body).toMatchObject({ version: 2, approved: false, inForce: { version: 1, isDraft: false, values: { painThreshold: 7 } } });
    const older = await agent.get(`${BASE}/threshold.default?version=1`).set('Cookie', expert.cookie);
    expect(older.body).toMatchObject({ version: 1, approved: true });
    expect((await agent.get(`${BASE}/threshold.default?version=9`).set('Cookie', expert.cookie)).status).toBe(404);
  });
});

describe('list', () => {
  it('groups by type, filters, counts the whole set and shows the lists', async () => {
    await seedThreshold('approved');
    await seedRedFlag();
    const expert = await account('expert');
    await agent.post(BASE).set('Cookie', expert.cookie).send(createBody());
    await agent.put(`${BASE}/threshold.default`).set('Cookie', expert.cookie).send(thresholdEdit({ painThreshold: 3 }));

    const all = await agent.get(BASE).set('Cookie', expert.cookie);
    expect(all.status).toBe(200);
    expect(listResponse.parse(all.body)).toEqual(all.body);
    expect(all.body.summary).toEqual({ total: 3, pending: 3 });
    expect(all.body.sections.map((s: { type: string; count: number }) => [s.type, s.count])).toEqual([['red_flag', 1], ['threshold', 1], ['intensity_limit', 1]]);
    expect(all.body.sections[1].items[0]).toMatchObject({ ruleKey: 'threshold.default', approved: false, version: 2, inForceVersion: 1, inForceIsDraft: false });
    expect(all.body.lists.redFlags.items).toEqual([{ key: 'night_pain', label: 'Geceleri geçmeyen ağrı' }]);
    expect(all.body.lists.chronicConditions.approved).toBe(false);

    const approvedOnly = await agent.get(`${BASE}?approval=approved`).set('Cookie', expert.cookie);
    expect(approvedOnly.body.sections.every((s: { count: number }) => s.count === 0)).toBe(true);
    expect(approvedOnly.body.summary.total).toBe(3);
    const search = await agent.get(`${BASE}?q=GECELERİ`).set('Cookie', expert.cookie);
    expect(search.body.sections[0].count).toBe(1);
    expect(search.body.sections[1].count).toBe(0);
  });
});
