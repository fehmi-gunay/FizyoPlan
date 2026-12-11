/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call -- supertest bodies are untyped JSON */
import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { signSession } from '../../src/auth/session.js';
import { readCurrentLibrary } from '../../src/clinical-data/index.js';
import { clinicalListItem } from '../../src/db/schema/clinical-list-item.js';
import { exercise, exerciseVersion } from '../../src/db/schema/exercise.js';
import { user, type UserRole } from '../../src/db/schema/user.js';
import { buildCandidateList } from '../../src/domain/clinical/index.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { createPanelExercisesRouter } from '../../src/panel-exercises/router.js';
import { examples } from '../../src/panel-exercises/contract.js';
import { buildTestApp } from '../helpers/test-app.js';
import { clearTables, closeTestDb, db } from '../helpers/test-db.js';

// KAPSAM K-16 (versions, approval by an expert only, approver + time, version conflict), K-17 (unapproved or
// approval-removed exercises never enter the candidate list), K-2 (no role/approved/version from a body), § 6 limits.

const NOW = new Date('2027-03-15T10:00:00Z');
const app = buildTestApp({ routes: (a) => mountRouter(a, '/api/panel/exercises', createPanelExercisesRouter({ now: () => NOW })) });
const agent = app.agent;
const BASE = '/api/panel/exercises';

async function clearAll(): Promise<void> {
  await clearTables(exerciseVersion, exercise, clinicalListItem, user);
}

beforeEach(async () => {
  await clearAll();
  await db.insert(clinicalListItem).values([
    { kind: 'chronic_condition', itemKey: 'osteoporosis', label: 'Kemik erimesi', sortOrder: 1, createdAt: NOW },
    { kind: 'chronic_condition', itemKey: 'lumbar_disc_herniation', label: 'Bel fıtığı', sortOrder: 2, createdAt: NOW },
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

const body = (patch: Record<string, unknown> = {}) => ({ ...examples.createBody, ...patch });

async function createAs(cookie: string, patch: Record<string, unknown> = {}) {
  const res = await agent.post(BASE).set('Cookie', cookie).send(body(patch));
  expect(res.status).toBe(201);
  return res.body as { id: number; version: number; approval: { approved: boolean } };
}

describe('access', () => {
  it('needs a session, and refuses the user role', async () => {
    expect((await agent.get(BASE)).status).toBe(401);
    const u = await account('user');
    const res = await agent.get(BASE).set('Cookie', u.cookie);
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ code: 'ERR_FORBIDDEN' });
  });

  it('K-16: an admin reads and edits but can neither approve nor remove approval', async () => {
    const expert = await account('expert');
    const admin = await account('admin');
    const created = await createAs(admin.cookie);
    expect((await agent.get(BASE).set('Cookie', admin.cookie)).status).toBe(200);
    expect((await agent.get(`${BASE}/options`).set('Cookie', admin.cookie)).status).toBe(200);

    const approve = await agent.post(`${BASE}/${created.id}/approve`).set('Cookie', admin.cookie).send({ baseVersion: 1 });
    expect(approve.status).toBe(403);
    await agent.post(`${BASE}/${created.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });
    const remove = await agent.post(`${BASE}/${created.id}/remove-approval`).set('Cookie', admin.cookie);
    expect(remove.status).toBe(403);
    // an admin's own edit can be approved by an expert
    const edit = await agent.put(`${BASE}/${created.id}`).set('Cookie', admin.cookie).send({ ...body(), baseVersion: 1 });
    expect(edit.status).toBe(200);
  });
});

describe('K-16 create and edit', () => {
  it('a new exercise is version 1, unapproved, with creator and no approver', async () => {
    const expert = await account('expert', 'Elif');
    const res = await agent.post(BASE).set('Cookie', expert.cookie).send(body());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      version: 1,
      currentVersion: 1,
      measure: 'duration',
      approval: { approved: false, approvalRemoved: false, approvedBy: null, approvedAt: null },
      lastApproved: null,
      savedBy: { displayName: 'Elif Test' },
      contraindications: [{ key: 'osteoporosis', label: 'Kemik erimesi' }],
      activePlans: [],
    });
  });

  it('K-2: role, approved, version and approver sent in a body are ignored', async () => {
    const expert = await account('expert');
    const res = await agent
      .post(BASE)
      .set('Cookie', expert.cookie)
      .send(body({ approved: true, approvedBy: expert.id, approvedAt: NOW.toISOString(), version: 9, role: 'admin', approvalRemoved: true }));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ version: 1, approval: { approved: false, approvedBy: null, approvalRemoved: false } });
    const [row] = await db.select().from(exerciseVersion);
    expect(row).toMatchObject({ version: 1, approved: false, approvedBy: null });
  });

  it('an edit of an approved exercise inserts version + 1 unapproved and keeps the old row', async () => {
    const expert = await account('expert');
    const created = await createAs(expert.cookie);
    await agent.post(`${BASE}/${created.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });

    const res = await agent.put(`${BASE}/${created.id}`).set('Cookie', expert.cookie).send({ ...body({ name: 'Yeni ad' }), baseVersion: 1, approved: true, version: 7 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      version: 2,
      name: 'Yeni ad',
      approval: { approved: false },
      lastApproved: { version: 1, approvedBy: { displayName: 'expert Test' } },
    });
    const rows = await db.select().from(exerciseVersion).where(eq(exerciseVersion.exerciseId, created.id));
    expect(rows.map((r) => [r.version, r.name === 'Yeni ad', r.approved])).toEqual([
      [1, false, true],
      [2, true, false],
    ]);
    const old = await agent.get(`${BASE}/${created.id}?version=1`).set('Cookie', expert.cookie);
    expect(old.body).toMatchObject({ version: 1, currentVersion: 2, approval: { approved: true } });
  });

  it('K-16: a stale baseVersion saves nothing and answers ERR_VERSION_CONFLICT with who and when', async () => {
    const expert = await account('expert');
    const kerem = await account('admin', 'Kerem');
    const created = await createAs(expert.cookie);
    await agent.put(`${BASE}/${created.id}`).set('Cookie', kerem.cookie).send({ ...body({ name: 'Kerem sürümü' }), baseVersion: 1 });

    const res = await agent.put(`${BASE}/${created.id}`).set('Cookie', expert.cookie).send({ ...body(), baseVersion: 1 });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      code: 'ERR_VERSION_CONFLICT',
      conflict: { currentVersion: 2, savedBy: { displayName: 'Kerem Test' }, savedAt: NOW.toISOString() },
    });
    expect(await db.select().from(exerciseVersion)).toHaveLength(2);

    // "Yine de kaydet": the same body with baseVersion = currentVersion saves version 3
    const again = await agent.put(`${BASE}/${created.id}`).set('Cookie', expert.cookie).send({ ...body(), baseVersion: 2 });
    expect(again.status).toBe(200);
    expect(again.body.version).toBe(3);
  });

  it('answers 404 for an unknown exercise or version', async () => {
    const expert = await account('expert');
    const created = await createAs(expert.cookie);
    expect((await agent.get(`${BASE}/999999`).set('Cookie', expert.cookie)).status).toBe(404);
    expect((await agent.get(`${BASE}/${created.id}?version=5`).set('Cookie', expert.cookie)).status).toBe(404);
    expect((await agent.put(`${BASE}/999999`).set('Cookie', expert.cookie).send({ ...body(), baseVersion: 1 })).status).toBe(404);
  });
});

describe('§ 6 field limits', () => {
  it('refuses a missing or non-https video URL, bad ranges and unknown or repeated contraindications', async () => {
    const expert = await account('expert');
    const post = (patch: Record<string, unknown>) => agent.post(BASE).set('Cookie', expert.cookie).send(body(patch));

    expect((await post({ videoUrl: undefined })).body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { videoUrl: 'required' } });
    expect((await post({ videoUrl: 'https://video.example/a.mp4' })).body.fields).toEqual({ videoUrl: 'invalid' });
    expect((await post({ videoUrl: '/baska/a.mp4' })).body.fields).toEqual({ videoUrl: 'invalid' });
    expect((await post({ videoUrl: '/videolar/Kopru Kurma.mp4' })).body.fields).toEqual({ videoUrl: 'invalid' });
    expect((await post({ name: 'x'.repeat(101) })).body.fields).toEqual({ name: 'too_big' });
    expect((await post({ sets: { min: 4, max: 2 } })).body.fields).toEqual({ 'sets.min': 'invalid', 'sets.max': 'invalid' });
    // the createBody example is a duration exercise: its own range is required, the reps range is not
    expect((await post({ duration: undefined })).body.fields).toEqual({ duration: 'required' });
    // an explicit null for the chosen range is a wrong value, not a missing one
    expect((await post({ duration: null })).body.fields).toEqual({ duration: 'invalid' });
    expect((await post({ measure: 'reps' })).body.fields).toEqual({ reps: 'required' });
    expect((await post({ measure: undefined })).body.fields).toEqual({ measure: 'invalid' });
    expect((await post({ contraindications: ['nope'] })).body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { contraindications: 'invalid' } });
    expect((await post({ contraindications: ['osteoporosis', 'osteoporosis'] })).status).toBe(400);
    expect(await db.select().from(exerciseVersion)).toHaveLength(0);
    // a path on our own server is accepted
    expect((await post({ videoUrl: '/videolar/kopru-kurma.mp4' })).status).toBe(201);
  });
});

describe('K-8 / § 6 the range of the unused measure is empty', () => {
  it('a duration exercise stores no reps range and a reps exercise no duration range', async () => {
    const expert = await account('expert');
    const timed = await agent.post(BASE).set('Cookie', expert.cookie).send(body());
    expect(timed.body).toMatchObject({ measure: 'duration', reps: null, duration: { min: 20, max: 40 } });
    const reps = await agent
      .post(BASE)
      .set('Cookie', expert.cookie)
      .send(body({ measure: 'reps', reps: { min: 8, max: 15 }, duration: undefined }));
    expect(reps.status).toBe(201);
    expect(reps.body).toMatchObject({ measure: 'reps', reps: { min: 8, max: 15 }, duration: null });
    const rows = await db.select().from(exerciseVersion).orderBy(exerciseVersion.id);
    expect(rows.map((r) => [r.measure, r.repsMin, r.repsMax, r.durationMin, r.durationMax])).toEqual([
      ['duration', null, null, 20, 40],
      ['reps', 8, 15, null, null],
    ]);
  });

  it('a range sent for the unused measure is ignored and stored as null, even a malformed one', async () => {
    const expert = await account('expert');
    const res = await agent
      .post(BASE)
      .set('Cookie', expert.cookie)
      .send(body({ reps: { min: 9, max: 2 } }));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ measure: 'duration', reps: null, duration: { min: 20, max: 40 } });
    const [row] = await db.select().from(exerciseVersion);
    expect(row).toMatchObject({ repsMin: null, repsMax: null, durationMin: 20, durationMax: 40 });
  });

  it('an edit can switch the measure: the old range is emptied in the new version, the old version keeps its own', async () => {
    const expert = await account('expert');
    const created = await createAs(expert.cookie);
    const res = await agent
      .put(`${BASE}/${created.id}`)
      .set('Cookie', expert.cookie)
      .send({ ...body({ measure: 'reps', reps: { min: 5, max: 10 } }), baseVersion: 1 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ version: 2, measure: 'reps', reps: { min: 5, max: 10 }, duration: null });
    const old = await agent.get(`${BASE}/${created.id}?version=1`).set('Cookie', expert.cookie);
    expect(old.body).toMatchObject({ measure: 'duration', reps: null, duration: { min: 20, max: 40 } });
    const missing = await agent
      .put(`${BASE}/${created.id}`)
      .set('Cookie', expert.cookie)
      .send({ ...body({ measure: 'reps' }), reps: undefined, baseVersion: 2 });
    expect(missing.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { reps: 'required' } });
  });
});

describe('K-16 approve and remove approval', () => {
  it('approving stores approver and time; approving twice is ERR_INVALID_STATE; a stale baseVersion conflicts', async () => {
    const expert = await account('expert', 'Elif');
    const created = await createAs(expert.cookie);

    const stale = await agent.post(`${BASE}/${created.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 3 });
    expect(stale.status).toBe(409);
    expect(stale.body.code).toBe('ERR_VERSION_CONFLICT');

    const ok = await agent.post(`${BASE}/${created.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });
    expect(ok.status).toBe(200);
    expect(ok.body.approval).toEqual({ approved: true, approvalRemoved: false, approvedBy: { displayName: 'Elif Test' }, approvedAt: NOW.toISOString() });

    const twice = await agent.post(`${BASE}/${created.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });
    expect(twice.status).toBe(409);
    expect(twice.body).toEqual({ code: 'ERR_INVALID_STATE' });
  });

  it('K-17: remove approval locks the exercise; a later approve unlocks it; nothing to remove before any approval', async () => {
    const expert = await account('expert');
    const created = await createAs(expert.cookie);
    const early = await agent.post(`${BASE}/${created.id}/remove-approval`).set('Cookie', expert.cookie);
    expect(early.status).toBe(409);

    await agent.post(`${BASE}/${created.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });
    const removed = await agent.post(`${BASE}/${created.id}/remove-approval`).set('Cookie', expert.cookie);
    expect(removed.status).toBe(200);
    expect(removed.body).toMatchObject({ version: 1, approval: { approved: false, approvalRemoved: true } });
    expect((await agent.post(`${BASE}/${created.id}/remove-approval`).set('Cookie', expert.cookie)).status).toBe(409);

    const again = await agent.post(`${BASE}/${created.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });
    expect(again.body.approval).toMatchObject({ approved: true, approvalRemoved: false });
  });

  it('remove approval is allowed while a newer version awaits approval', async () => {
    const expert = await account('expert');
    const created = await createAs(expert.cookie);
    await agent.post(`${BASE}/${created.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });
    await agent.put(`${BASE}/${created.id}`).set('Cookie', expert.cookie).send({ ...body(), baseVersion: 1 });
    const res = await agent.post(`${BASE}/${created.id}/remove-approval`).set('Cookie', expert.cookie);
    expect(res.status).toBe(200);
    expect(res.body.approval.approvalRemoved).toBe(true);
  });
});

describe('K-17 candidate list', () => {
  const survey = { painRegions: ['shoulder'], chronicConditions: [] } as unknown as Parameters<typeof buildCandidateList>[1];

  it('an unapproved, newly edited or approval-removed exercise never enters the candidate list', async () => {
    const expert = await account('expert');
    const fresh = await createAs(expert.cookie);
    const edited = await createAs(expert.cookie);
    const removed = await createAs(expert.cookie);
    const good = await createAs(expert.cookie);
    for (const e of [edited, removed, good]) await agent.post(`${BASE}/${e.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });
    await agent.put(`${BASE}/${edited.id}`).set('Cookie', expert.cookie).send({ ...body(), baseVersion: 1 });
    await agent.post(`${BASE}/${removed.id}/remove-approval`).set('Cookie', expert.cookie);

    const candidates = buildCandidateList(await readCurrentLibrary(db), survey);

    expect(candidates.map((c) => c.id)).toEqual([good.id]);
    expect(candidates.map((c) => c.id)).not.toContain(fresh.id);

    // approving the edited one brings it back
    await agent.post(`${BASE}/${edited.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 2 });
    const after = buildCandidateList(await readCurrentLibrary(db), survey);
    expect(after.map((c) => c.id).sort()).toEqual([edited.id, good.id].sort());
  });
});

describe('list and filters', () => {
  it('filters by name, region, difficulty and approval; the summary counts the whole library', async () => {
    const expert = await account('expert');
    const a = await createAs(expert.cookie, { name: 'Alfa', region: 'neck', difficulty: 'easy' });
    await createAs(expert.cookie, { name: 'Beta_%', region: 'knee', difficulty: 'hard' });
    await agent.post(`${BASE}/${a.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 });
    const get = (q: string) => agent.get(`${BASE}?${q}`).set('Cookie', expert.cookie);

    const all = await get('');
    expect(all.body.items.map((i: { name: string }) => i.name)).toEqual(['Alfa', 'Beta_%']);
    expect(all.body.summary).toEqual({ total: 2, pending: 1 });
    expect((await get('approval=pending')).body.items.map((i: { name: string }) => i.name)).toEqual(['Beta_%']);
    expect((await get('approval=approved')).body.summary).toEqual({ total: 2, pending: 1 });
    expect((await get('region=neck')).body.total).toBe(1);
    expect((await get('difficulty=hard')).body.total).toBe(1);
    expect((await get('q=%25')).body.total).toBe(1);
    expect((await get('q=alf&sort=name&order=desc')).body.total).toBe(1);
    expect((await get('pageSize=51')).status).toBe(400);
  });
});

describe('K-16 concurrent saves', () => {
  it('two PUTs with the same baseVersion: one saves, one gets ERR_VERSION_CONFLICT, exactly one new version row', async () => {
    const expert = await account('expert');
    const created = await createAs(expert.cookie);
    const put = (name: string) => agent.put(`${BASE}/${created.id}`).set('Cookie', expert.cookie).send({ ...body({ name }), baseVersion: 1 });

    const results = await Promise.all([put('A'), put('B')]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const loser = results.find((r) => r.status === 409)!;
    expect(loser.body.code).toBe('ERR_VERSION_CONFLICT');
    expect(loser.body.conflict.currentVersion).toBe(2);
    const rows = await db.select().from(exerciseVersion).where(eq(exerciseVersion.exerciseId, created.id));
    expect(rows.map((r) => r.version).sort()).toEqual([1, 2]);
  });

  it('approve and PUT at once on the same version: the approval never lands on a version nobody read', async () => {
    const expert = await account('expert');
    const created = await createAs(expert.cookie);

    const [approve, edit] = await Promise.all([
      agent.post(`${BASE}/${created.id}/approve`).set('Cookie', expert.cookie).send({ baseVersion: 1 }),
      agent.put(`${BASE}/${created.id}`).set('Cookie', expert.cookie).send({ ...body({ name: 'Edit' }), baseVersion: 1 }),
    ]);

    const rows = await db.select().from(exerciseVersion).where(eq(exerciseVersion.exerciseId, created.id));
    // Either order is valid, but never an approved version 2 and never two versions both approved
    if (approve.status === 200) {
      expect(edit.status).toBe(200);
      expect(rows.map((r) => [r.version, r.approved]).sort()).toEqual([[1, true], [2, false]]);
    } else {
      expect(approve.status).toBe(409);
      expect(approve.body.code).toBe('ERR_VERSION_CONFLICT');
      expect(rows.map((r) => [r.version, r.approved]).sort()).toEqual([[1, false], [2, false]]);
    }
  });
});

describe('Turkish search', () => {
  it('q matches ı / I and İ / i the Turkish way', async () => {
    const expert = await account('expert');
    await createAs(expert.cookie, { name: 'Isınma hareketi' });
    await createAs(expert.cookie, { name: 'İleri esneme' });
    const count = async (q: string) => (await agent.get(`${BASE}`).query({ q }).set('Cookie', expert.cookie)).body.total as number;

    expect(await count('ısınma')).toBe(1);
    expect(await count('ISINMA')).toBe(1);
    expect(await count('ileri')).toBe(1);
    expect(await count('İLERİ')).toBe(1);
  });
});
