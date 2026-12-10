import { eq, sql } from 'drizzle-orm';
import type { Express } from 'express';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { hashSecret } from '../../src/auth/credentials.js';
import { SESSION_COOKIE, signSession } from '../../src/auth/session.js';
import { feedback, progressRecord } from '../../src/db/schema/exercise-day.js';
import { loginLog } from '../../src/db/schema/login-log.js';
import { passwordResetCode } from '../../src/db/schema/password-reset.js';
import { susResponse, susSnooze } from '../../src/db/schema/sus.js';
import { planReview } from '../../src/db/schema/panel-review.js';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { healthSurvey } from '../../src/db/schema/survey.js';
import { user } from '../../src/db/schema/user.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { emailKeyOf } from '../../src/password-reset/reset-code.js';
import { getMyDataResponse, getProfileResponse } from '../../src/profile/contract.js';
import { createProfileRouter } from '../../src/profile/router.js';
import { makeTestCredential } from '../helpers/auth-app.js';
import { buildTestApp } from '../helpers/test-app.js';
import { closeTestDb, db } from '../helpers/test-db.js';
import { FIXED_NOW, resetPlanTables, seedClinicalData, seedExercise, seedSurvey } from '../plan/helpers.js';

// K-22 (🧪): account deletion with the password, everything at once; K-25 sign-in logs stay as "silinmiş kullanıcı";
// K-2 own data only; İG-09 "my data"; K-27 limit.

beforeEach(async () => {
  await db.delete(passwordResetCode).where(sql`id >= 0`);
  await resetPlanTables();
});
afterAll(async () => {
  await db.delete(passwordResetCode).where(sql`id >= 0`);
  await resetPlanTables();
  await closeTestDb();
});

function buildApp() {
  return buildTestApp({ routes: (app: Express) => mountRouter(app, '/api/profile', createProfileRouter({ now: () => FIXED_NOW })) });
}

let counter = 0;
const credential = makeTestCredential();

async function makeUser(role: 'user' | 'expert' | 'admin' = 'user', password = credential) {
  counter += 1;
  const [created] = await db
    .insert(user)
    .values({
      firstName: 'Ayşe',
      lastName: 'Yılmaz',
      birthDate: '1974-05-14',
      email: `profile${counter}@example.com`,
      passwordHash: await hashSecret(password),
      role,
      kvkkConsentAt: FIXED_NOW,
      createdAt: FIXED_NOW,
      updatedAt: FIXED_NOW,
    })
    .$returningId();
  const id = created!.id;
  const [row] = await db.select({ email: user.email }).from(user).where(eq(user.id, id));
  return { id, email: row!.email, cookie: `${SESSION_COOKIE}=${signSession({ userId: id, sessionVersion: 0 })}` };
}

/** A survey, a plan with two exercises, one marked (progress + feedback), an expert review and sign-in logs. */
async function seedHealthData(userId: number, expertId: number, exerciseId: number, note = 'note') {
  const surveyId = await seedSurvey(userId, { chronicConditions: ['diabetes'] });
  const [plan] = await db
    .insert(exercisePlan)
    .values({ userId, surveyId, status: 'active', startDate: '2027-03-10', endDate: '2027-04-06', ruleVersion: 1, promptVersion: 'p', createdAt: FIXED_NOW })
    .$returningId();
  const rows = await db
    .insert(planExercise)
    .values([
      { planId: plan!.id, exerciseId, exerciseVersion: 1, week: 1, day: 1, sets: 2, reps: 10, durationSeconds: 60 },
      { planId: plan!.id, exerciseId, exerciseVersion: 1, week: 1, day: 2, sets: 2, reps: 10, durationSeconds: 60 },
    ])
    .$returningId();
  const doneId = rows[0]!.id;
  await db.insert(progressRecord).values({ planId: plan!.id, planExerciseId: doneId, recordedAt: new Date('2027-03-11T08:00:00Z') });
  await db.insert(feedback).values({ planId: plan!.id, planExerciseId: doneId, recordedAt: new Date('2027-03-11T08:00:00Z'), pain: 2, difficulty: 3, note });
  await db.insert(planReview).values({ planId: plan!.id, expertId, decision: 'suitable', createdAt: FIXED_NOW, updatedAt: FIXED_NOW });
  await db.insert(loginLog).values([
    { userId, subject: 'user', event: 'sign_in', result: 'success', ip: '127.0.0.1', createdAt: new Date('2027-03-12T06:00:00Z') },
    { userId, subject: 'user', event: 'sign_in', result: 'failure', failureReason: 'wrong_password', ip: '127.0.0.1', createdAt: FIXED_NOW },
  ]);
  return { planId: plan!.id, surveyId };
}

async function seedSus(userId: number) {
  await db.insert(susResponse).values({ userId, answers: [4, 2, 4, 1, 4, 2, 5, 2, 4, 2], score: 80, createdAt: new Date('2027-03-14T08:00:00Z') });
  await db.insert(susSnooze).values({ userId, snoozedUntil: '2027-03-16', updatedAt: FIXED_NOW });
}

/** Row counts of every table in the test database (the migration table excluded). */
async function tableCounts(): Promise<Record<string, number>> {
  const [tables] = (await db.execute(
    sql`select table_name as name from information_schema.tables where table_schema = database() and table_type = 'BASE TABLE' and table_name <> '__drizzle_migrations'`,
  )) as unknown as [{ name: string }[]];
  const counts: Record<string, number> = {};
  for (const { name } of tables) {
    const [rows] = (await db.execute(sql.raw(`select count(*) as n from \`${name}\``))) as unknown as [{ n: number }[]];
    counts[name] = Number(rows[0]!.n);
  }
  return counts;
}

const del = (agent: ReturnType<typeof buildApp>['agent'], cookie: string, password: string) =>
  agent.post('/api/profile/delete').set('Cookie', cookie).send({ password });

describe('POST /api/profile/delete (K-22)', () => {
  it('removes every row of the user from every table, keeps other users untouched and the sign-in logs as deleted_user', async () => {
    await seedClinicalData();
    const expert = await makeUser('expert');
    const exerciseId = await seedExercise();
    const other = await makeUser();
    await seedHealthData(other.id, expert.id, exerciseId, 'other note');
    await db.insert(passwordResetCode).values({ emailKey: emailKeyOf(other.email), codeHash: 'h', expiresAt: FIXED_NOW, createdAt: FIXED_NOW });
    await seedSus(other.id);
    const baseline = await tableCounts();

    const victim = await makeUser();
    await seedHealthData(victim.id, expert.id, exerciseId);
    await db.insert(passwordResetCode).values({ emailKey: emailKeyOf(victim.email), codeHash: 'h', expiresAt: FIXED_NOW, createdAt: FIXED_NOW });
    await seedSus(victim.id);
    const withVictim = await tableCounts();
    expect(withVictim['ExercisePlan']).toBe(baseline['ExercisePlan']! + 1);
    expect(withVictim['SusResponse']).toBe(baseline['SusResponse']! + 1);
    expect(withVictim['SusSnooze']).toBe(baseline['SusSnooze']! + 1);
    expect(withVictim['Feedback']).toBe(baseline['Feedback']! + 1);

    const app = buildApp();
    const res = await del(app.agent, victim.cookie, credential);

    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    const after = await tableCounts();
    // Every table is back to the state without the victim, except the sign-in log: its two rows stay
    for (const [table, n] of Object.entries(baseline)) {
      expect(after[table], table).toBe(table === 'LoginLog' ? n + 2 : n);
    }
    expect(await db.select().from(user).where(eq(user.id, victim.id))).toHaveLength(0);
    const kept = await db.select().from(loginLog).where(eq(loginLog.subject, 'deleted_user'));
    expect(kept).toHaveLength(2);
    expect(kept.every((row) => row.userId === null)).toBe(true);
    // The other user's data is whole
    expect(await db.select().from(healthSurvey).where(eq(healthSurvey.userId, other.id))).toHaveLength(1);
    const resetRows = await db.select().from(passwordResetCode);
    expect(resetRows.map((r) => r.emailKey)).toEqual([emailKeyOf(other.email)]);
    expect((await db.select().from(feedback))[0]!.note).toBe('other note');
    const log = await db.select().from(loginLog).where(eq(loginLog.userId, other.id));
    expect(log.every((row) => row.subject === 'user')).toBe(true);
  });

  it('ends the session and clears the cookie', async () => {
    const u = await makeUser();
    const app = buildApp();
    const res = await del(app.agent, u.cookie, credential);
    expect(res.status).toBe(204);
    const cleared = (res.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith(`${SESSION_COOKIE}=;`));
    expect(cleared).toBeDefined();
    const again = await app.agent.get('/api/profile').set('Cookie', u.cookie);
    expect(again.status).toBe(401);
  });

  it('a wrong password deletes nothing and answers ERR_INVALID_CREDENTIALS 401', async () => {
    const u = await makeUser();
    const before = await tableCounts();
    const res = await del(buildApp().agent, u.cookie, `${credential}x`);
    expect(res.status).toBe(401);
    expect((res.body as { code: string }).code).toBe('ERR_INVALID_CREDENTIALS');
    expect(await tableCounts()).toEqual(before);
  });

  it('a missing or empty password is ERR_INVALID_INPUT and deletes nothing', async () => {
    const u = await makeUser();
    const app = buildApp();
    const missing = await app.agent.post('/api/profile/delete').set('Cookie', u.cookie).send({});
    expect(missing.status).toBe(400);
    expect((missing.body as { fields: Record<string, string> }).fields['password']).toBe('required');
    const empty = await del(app.agent, u.cookie, '');
    expect((empty.body as { fields: Record<string, string> }).fields['password']).toBe('too_small');
    expect(await db.select().from(user).where(eq(user.id, u.id))).toHaveLength(1);
  });

  it('is 401 without a session', async () => {
    const res = await buildApp().agent.post('/api/profile/delete').send({ password: credential });
    expect(res.status).toBe(401);
  });

  it.each(['expert', 'admin'] as const)('an %s cannot delete the account (403) and nothing is deleted', async (role) => {
    const u = await makeUser(role);
    const res = await del(buildApp().agent, u.cookie, credential);
    expect(res.status).toBe(403);
    expect((res.body as { code: string }).code).toBe('ERR_FORBIDDEN');
    expect(await db.select().from(user).where(eq(user.id, u.id))).toHaveLength(1);
  });

  it('limits wrong passwords: the 11th attempt is ERR_RATE_LIMITED 429', async () => {
    const u = await makeUser();
    const app = buildApp();
    for (let i = 0; i < 10; i += 1) {
      expect((await del(app.agent, u.cookie, `${credential}x`)).status).toBe(401);
    }
    const res = await del(app.agent, u.cookie, credential);
    expect(res.status).toBe(429);
    expect((res.body as { code: string }).code).toBe('ERR_RATE_LIMITED');
    expect(await db.select().from(user).where(eq(user.id, u.id))).toHaveLength(1);
  });
});

describe('PATCH /api/profile (name)', () => {
  it('changes the name, trims it, and drops every other field (K-2)', async () => {
    const u = await makeUser();
    const res = await buildApp()
      .agent.patch('/api/profile')
      .set('Cookie', u.cookie)
      .send({ firstName: '  Fatma ', lastName: 'Kaya', email: 'x@example.com', role: 'admin', birthDate: '2000-01-01', id: 999 });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { firstName: 'Fatma', lastName: 'Kaya' } });
    const [row] = await db.select().from(user).where(eq(user.id, u.id));
    expect(row).toMatchObject({ firstName: 'Fatma', lastName: 'Kaya', email: u.email, role: 'user', birthDate: '1974-05-14' });
  });

  it('validates the name: missing, empty after trimming, over 50', async () => {
    const u = await makeUser();
    const app = buildApp();
    const send = (body: object) => app.agent.patch('/api/profile').set('Cookie', u.cookie).send(body);
    const fields = (res: { body: unknown }) => (res.body as { fields: Record<string, string> }).fields;
    expect(fields(await send({ lastName: 'K' }))['firstName']).toBe('required');
    expect(fields(await send({ firstName: '   ', lastName: 'K' }))['firstName']).toBe('too_small');
    expect(fields(await send({ firstName: 'A', lastName: 'x'.repeat(51) }))['lastName']).toBe('too_big');
    expect((await send({ firstName: 'A', lastName: 'x'.repeat(50) })).status).toBe(200);
  });

  it('is closed to experts and admins', async () => {
    const e = await makeUser('expert');
    const res = await buildApp().agent.patch('/api/profile').set('Cookie', e.cookie).send({ firstName: 'A', lastName: 'B' });
    expect(res.status).toBe(403);
  });
});

describe('GET /api/profile and GET /api/profile/data (İG-09)', () => {
  it('GET / returns the account, the newest survey with labels and a SUS state, matching the contract', async () => {
    await seedClinicalData();
    const expert = await makeUser('expert');
    const exerciseId = await seedExercise();
    const u = await makeUser();
    await seedSurvey(u.id, { createdAt: new Date('2027-01-01T00:00:00Z'), heightCm: 160 });
    await seedHealthData(u.id, expert.id, exerciseId);
    const res = await buildApp().agent.get('/api/profile').set('Cookie', u.cookie);
    expect(res.status).toBe(200);
    const body = getProfileResponse.parse(res.body);
    expect(body.user).toMatchObject({ firstName: 'Ayşe', email: u.email, birthDate: '1974-05-14', age: 52 });
    expect(body.survey?.heightCm).toBe(175);
    expect(body.survey?.chronicConditions).toEqual([{ key: 'diabetes', label: 'Diyabet' }]);
    expect(body.sus.status).toBe('not_offered');
  });

  it('GET / has survey null when none was saved', async () => {
    const u = await makeUser();
    const res = await buildApp().agent.get('/api/profile').set('Cookie', u.cookie);
    expect(getProfileResponse.parse(res.body).survey).toBeNull();
  });

  it('GET /data returns every section with only the own data', async () => {
    await seedClinicalData();
    const expert = await makeUser('expert');
    const exerciseId = await seedExercise({ name: 'Köprü kurma' });
    const other = await makeUser();
    await seedHealthData(other.id, expert.id, exerciseId, 'secret of the other');
    const u = await makeUser();
    const { planId } = await seedHealthData(u.id, expert.id, exerciseId, 'my note');
    // a rejected plan: never started, not viewable
    const rejectedSurvey = await seedSurvey(u.id, { createdAt: new Date('2027-03-02T00:00:00Z') });
    await db.insert(exercisePlan).values({ userId: u.id, surveyId: rejectedSurvey, status: 'terminated', ruleVersion: 1, promptVersion: 'p', createdAt: FIXED_NOW });

    const res = await buildApp().agent.get('/api/profile/data').set('Cookie', u.cookie);

    expect(res.status).toBe(200);
    const body = getMyDataResponse.parse(res.body);
    expect(body.account).toMatchObject({ email: u.email, lastSignInAt: '2027-03-12T06:00:00.000Z' });
    expect(body.surveys).toHaveLength(2);
    expect(body.surveys[0]!.createdAt > body.surveys[1]!.createdAt).toBe(true);
    expect(body.plans).toHaveLength(2);
    expect(body.plans[0]).toMatchObject({ status: 'terminated', startDate: null, viewable: false, totalCount: 0 });
    expect(body.plans[1]).toMatchObject({ id: planId, status: 'active', doneCount: 1, totalCount: 2, percent: 50, viewable: true });
    expect(body.marks).toEqual([
      { date: '2027-03-11', items: [{ planExerciseId: expect.any(Number) as number, exerciseName: 'Köprü kurma', pain: 2, difficulty: 3, note: 'my note' }] },
    ]);
    expect(body.susAnswers).toBeNull();
    expect(body.susAnsweredAt).toBeNull();
    expect(JSON.stringify(res.body)).not.toContain('secret of the other');
  });

  it('GET /data returns the own SUS answers without a score; GET / shows the answered state', async () => {
    const u = await makeUser();
    await seedSus(u.id);
    const app = buildApp();
    const data = (await app.agent.get('/api/profile/data').set('Cookie', u.cookie)).body as Record<string, unknown>;
    expect(data['susAnswers']).toEqual([4, 2, 4, 1, 4, 2, 5, 2, 4, 2]);
    expect(data['susAnsweredAt']).toBe('2027-03-14T08:00:00.000Z');
    expect(JSON.stringify(data)).not.toContain('score');
    const profile = (await app.agent.get('/api/profile').set('Cookie', u.cookie)).body as { sus: { status: string } };
    expect(profile.sus.status).toBe('answered');
  });

  it('is 401 without a session and 403 for an expert', async () => {
    const app = buildApp();
    expect((await app.agent.get('/api/profile/data')).status).toBe(401);
    const e = await makeUser('expert');
    expect((await app.agent.get('/api/profile/data').set('Cookie', e.cookie)).status).toBe(403);
    expect((await app.agent.get('/api/profile').set('Cookie', e.cookie)).status).toBe(403);
  });
});
