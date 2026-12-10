import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { susResponse, susSnooze } from '../../src/db/schema/sus.js';
import { getSusStatusResponse, snoozeSusResponse, submitSusResponse } from '../../src/sus/contract.js';
import { deleteSusData, readSusAnswers, readSusOffer } from '../../src/sus/service.js';
import { closeTestDb, db } from '../helpers/test-db.js';
import { signUp } from '../plan/helpers.js';
import { appAt, FIXED_NOW, insertPlan, resetSusTables } from './helpers.js';

// K-21 🧪 offer rule (7 calendar days or ended), answered once, "Sonra" until the next Istanbul day, score never
// returned to the user, user only (K-2). FIXED_NOW = 2027-03-15 13:00 Istanbul.

beforeEach(resetSusTables);
afterAll(async () => {
  await resetSusTables();
  await closeTestDb();
});

const good = [4, 2, 4, 1, 4, 2, 5, 2, 4, 2]; // score 80
const statusOf = async (cookie: string, now?: Date) => (await appAt(now).agent.get('/api/sus/status').set('Cookie', cookie)).body as { status: string; snoozedUntil: string | null; answeredAt: string | null };

describe('offer rule', () => {
  it('no plan: not_offered', async () => {
    const u = await signUp();
    expect((await statusOf(u.cookie)).status).toBe('not_offered');
  });

  it.each([
    ['active, started 7 days ago (today = start + 7)', 'active', '2027-03-08', true],
    ['active, started 6 days ago', 'active', '2027-03-09', false],
    ['suspended, started 14 days ago (suspended days count)', 'suspended', '2027-03-01', true],
    ['under_review, started 10 days ago', 'under_review', '2027-03-05', true],
    ['pending_approval, never approved', 'pending_approval', null, false],
    ['completed (ended)', 'completed', '2027-02-01', true],
    ['terminated after approval, 2 days in', 'terminated', '2027-03-13', true],
    ['terminated without ever running', 'terminated', null, false],
  ] as const)('%s', async (_name, status, startDate, offered) => {
    const u = await signUp();
    await insertPlan(u.id, status, startDate, startDate ? '2027-04-30' : null);
    const body = await statusOf(u.cookie);
    expect(getSusStatusResponse.parse(body)).toEqual({ status: offered ? 'offered' : 'not_offered', snoozedUntil: null, answeredAt: null });
    expect(await readSusOffer(u.id, FIXED_NOW)).toBe(offered);
  });

  it('the day boundary is Istanbul midnight, not UTC', async () => {
    const u = await signUp();
    await insertPlan(u.id, 'active', '2027-03-09'); // 7 days from Istanbul day 2027-03-16
    expect((await statusOf(u.cookie, new Date('2027-03-15T20:59:00Z'))).status).toBe('not_offered'); // 23:59 on the 15th
    expect((await statusOf(u.cookie, new Date('2027-03-15T21:00:00Z'))).status).toBe('offered'); // 00:00 on the 16th
  });
});

describe('answering (once)', () => {
  it('saves the answer, answers without a score, and the status becomes answered', async () => {
    const u = await signUp();
    await insertPlan(u.id, 'completed', '2027-02-01');
    const res = await appAt().agent.post('/api/sus/answers').set('Cookie', u.cookie).send({ answers: good, userId: 999, score: 100 });
    expect(res.status).toBe(201);
    expect(submitSusResponse.parse(res.body)).toEqual({ answeredAt: FIXED_NOW.toISOString() });
    expect(JSON.stringify(res.body)).not.toContain('score');
    const [row] = await db.select().from(susResponse);
    expect(row).toMatchObject({ userId: u.id, answers: good, score: 80 }); // score computed by the server, not the body's 100
    const status = await statusOf(u.cookie);
    expect(status).toEqual({ status: 'answered', snoozedUntil: null, answeredAt: FIXED_NOW.toISOString() });
    expect(JSON.stringify(status)).not.toContain('score');
  });

  it('a second answer is refused with ERR_INVALID_STATE and the first stays', async () => {
    const u = await signUp();
    await insertPlan(u.id, 'completed', '2027-02-01');
    await appAt().agent.post('/api/sus/answers').set('Cookie', u.cookie).send({ answers: good });
    const again = await appAt().agent.post('/api/sus/answers').set('Cookie', u.cookie).send({ answers: [1, 5, 1, 5, 1, 5, 1, 5, 1, 5] });
    expect(again.status).toBe(409);
    expect(again.body).toEqual({ code: 'ERR_INVALID_STATE' });
    const rows = await db.select().from(susResponse);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.score).toBe(80);
  });

  it('two requests at once save one answer', async () => {
    const u = await signUp();
    await insertPlan(u.id, 'completed', '2027-02-01');
    const results = await Promise.all([
      appAt().agent.post('/api/sus/answers').set('Cookie', u.cookie).send({ answers: good }),
      appAt().agent.post('/api/sus/answers').set('Cookie', u.cookie).send({ answers: good }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await db.select().from(susResponse)).toHaveLength(1);
  });

  it('is refused while not offered', async () => {
    const u = await signUp();
    await insertPlan(u.id, 'active', '2027-03-12');
    const res = await appAt().agent.post('/api/sus/answers').set('Cookie', u.cookie).send({ answers: good });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ code: 'ERR_INVALID_STATE' });
    expect(await db.select().from(susResponse)).toHaveLength(0);
  });

  it('rejects anything but ten whole numbers 1-5', async () => {
    const u = await signUp();
    await insertPlan(u.id, 'completed', '2027-02-01');
    const send = (answers: unknown) => appAt().agent.post('/api/sus/answers').set('Cookie', u.cookie).send({ answers });
    const short = await send([1, 2, 3]);
    expect(short.status).toBe(400);
    expect(short.body).toMatchObject({ code: 'ERR_INVALID_INPUT', fields: { answers: 'too_small' } });
    const out = await send([1, 2, 3, 4, 5, 6, 1, 1, 1, 1]);
    expect(out.status).toBe(400);
    expect(out.body).toMatchObject({ fields: { 'answers.5': 'too_big' } });
    const zero = await send([0, 2, 3, 4, 5, 1, 1, 1, 1, 1]);
    expect(zero.body).toMatchObject({ fields: { 'answers.0': 'too_small' } });
    expect((await send([1.5, 2, 3, 4, 5, 1, 1, 1, 1, 1])).status).toBe(400);
    expect(await db.select().from(susResponse)).toHaveLength(0);
  });
});

describe('"Sonra" (snooze)', () => {
  it('hides the card until the next Istanbul day, then offers again', async () => {
    const u = await signUp();
    await insertPlan(u.id, 'completed', '2027-02-01');
    const res = await appAt().agent.post('/api/sus/snooze').set('Cookie', u.cookie).send({});
    expect(res.status).toBe(200);
    expect(snoozeSusResponse.parse(res.body)).toEqual({ status: 'snoozed', snoozedUntil: '2027-03-16' });
    expect(await statusOf(u.cookie)).toEqual({ status: 'snoozed', snoozedUntil: '2027-03-16', answeredAt: null });
    expect(await readSusOffer(u.id, FIXED_NOW)).toBe(false);
    // still hidden at 23:59 Istanbul, back at Istanbul midnight
    expect((await statusOf(u.cookie, new Date('2027-03-15T20:59:00Z'))).status).toBe('snoozed');
    expect((await statusOf(u.cookie, new Date('2027-03-15T21:00:00Z'))).status).toBe('offered');
  });

  it('snoozing after Istanbul midnight but before UTC midnight counts the Istanbul day', async () => {
    const u = await signUp();
    await insertPlan(u.id, 'completed', '2027-02-01');
    const late = new Date('2027-03-15T21:30:00Z'); // 00:30 on the 16th in Istanbul
    const res = await appAt(late).agent.post('/api/sus/snooze').set('Cookie', u.cookie).send({});
    expect(res.body).toEqual({ status: 'snoozed', snoozedUntil: '2027-03-17' });
  });

  it('snoozing again keeps one row; the survey can still be answered while snoozed', async () => {
    const u = await signUp();
    await insertPlan(u.id, 'completed', '2027-02-01');
    await appAt().agent.post('/api/sus/snooze').set('Cookie', u.cookie).send({});
    const again = await appAt().agent.post('/api/sus/snooze').set('Cookie', u.cookie).send({});
    expect(again.body).toEqual({ status: 'snoozed', snoozedUntil: '2027-03-16' });
    expect(await db.select().from(susSnooze)).toHaveLength(1);
    const answer = await appAt().agent.post('/api/sus/answers').set('Cookie', u.cookie).send({ answers: good });
    expect(answer.status).toBe(201);
  });

  it('is refused while not offered and after answering', async () => {
    const early = await signUp();
    await insertPlan(early.id, 'active', '2027-03-14');
    const no = await appAt().agent.post('/api/sus/snooze').set('Cookie', early.cookie).send({});
    expect(no.status).toBe(409);
    expect(no.body).toEqual({ code: 'ERR_INVALID_STATE' });
    const done = await signUp();
    await insertPlan(done.id, 'completed', '2027-02-01');
    await appAt().agent.post('/api/sus/answers').set('Cookie', done.cookie).send({ answers: good });
    expect((await appAt().agent.post('/api/sus/snooze').set('Cookie', done.cookie).send({})).status).toBe(409);
  });
});

describe('access (K-2)', () => {
  it('needs a session and the role user', async () => {
    expect((await appAt().agent.get('/api/sus/status')).status).toBe(401);
    expect((await appAt().agent.post('/api/sus/answers').send({ answers: good })).status).toBe(401);
    expect((await appAt().agent.post('/api/sus/snooze').send({})).status).toBe(401);
    for (const role of ['expert', 'admin'] as const) {
      const staff = await signUp(role);
      expect((await appAt().agent.get('/api/sus/status').set('Cookie', staff.cookie)).status).toBe(403);
      expect((await appAt().agent.post('/api/sus/answers').set('Cookie', staff.cookie).send({ answers: good })).status).toBe(403);
      expect((await appAt().agent.post('/api/sus/snooze').set('Cookie', staff.cookie).send({})).status).toBe(403);
    }
  });

  it("one user's answer never shows in another user's status", async () => {
    const a = await signUp();
    const b = await signUp();
    await insertPlan(a.id, 'completed', '2027-02-01');
    await insertPlan(b.id, 'completed', '2027-02-01');
    await appAt().agent.post('/api/sus/answers').set('Cookie', a.cookie).send({ answers: good });
    expect((await statusOf(b.cookie)).status).toBe('offered');
  });
});

describe('data helpers for the profile and account deletion', () => {
  it('readSusAnswers returns the own answers without a score; deleteSusData removes answer and snooze', async () => {
    const u = await signUp();
    expect(await readSusAnswers(u.id)).toBeNull();
    await insertPlan(u.id, 'completed', '2027-02-01');
    await appAt().agent.post('/api/sus/snooze').set('Cookie', u.cookie).send({});
    await appAt().agent.post('/api/sus/answers').set('Cookie', u.cookie).send({ answers: good });
    expect(await readSusAnswers(u.id)).toEqual({ answers: good, answeredAt: FIXED_NOW.toISOString() });
    await db.transaction((tx) => deleteSusData(tx, u.id));
    expect(await readSusAnswers(u.id)).toBeNull();
    expect(await db.select().from(susSnooze).where(eq(susSnooze.userId, u.id))).toHaveLength(0);
  });
});
