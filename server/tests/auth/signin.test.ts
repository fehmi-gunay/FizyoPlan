import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { loginLog } from '../../src/db/schema/login-log.js';
import { user } from '../../src/db/schema/user.js';
import { bodyOf, buildAuthApp, db, resetAuthTables, sessionCookie, validSignup } from '../helpers/auth-app.js';
import { closeTestDb } from '../helpers/test-db.js';

// KAPSAM § 4.3 K-2 sign-in answers, K-25 sign-in log, K-27 rate limit.

beforeEach(resetAuthTables);
afterAll(closeTestDb);

const correct = { email: validSignup.email, password: validSignup.password };
const wrongValue = `${validSignup.password}x`;

async function appWithUser() {
  const app = buildAuthApp();
  const res = await app.agent.post('/api/auth/signup').send(validSignup);
  await db.delete(loginLog).where(eq(loginLog.event, 'sign_in'));
  return { ...app, userId: bodyOf(res).user.id };
}

describe('POST /api/auth/signin', () => {
  it('signs in with the right credentials: 200, the public user and a session cookie', async () => {
    const { agent } = await appWithUser();

    const res = await agent.post('/api/auth/signin').send(correct);

    expect(res.status).toBe(200);
    expect(bodyOf(res).user).toMatchObject({ firstName: 'Ayşe', email: 'ayse@example.com', role: 'user' });
    expect(Object.keys(bodyOf(res).user as object).sort()).toEqual(['email', 'firstName', 'id', 'lastName', 'mustChangePassword', 'role', 'title']);
    expect((await agent.get('/api/auth/me').set('Cookie', sessionCookie(res))).status).toBe(200);
  });

  it('matches the email without regard to case and spaces', async () => {
    const { agent } = await appWithUser();

    const res = await agent.post('/api/auth/signin').send({ ...correct, email: ' AYSE@Example.com ' });

    expect(res.status).toBe(200);
  });

  it('answers a wrong value and an unknown email with the same status and body', async () => {
    const { agent } = await appWithUser();

    const wrong = await agent.post('/api/auth/signin').send({ email: correct.email, password: wrongValue });
    const unknown = await agent.post('/api/auth/signin').send({ email: 'nobody@example.com', password: correct.password });

    expect(wrong.status).toBe(401);
    expect(wrong.body).toEqual({ code: 'ERR_INVALID_CREDENTIALS' });
    expect(unknown.status).toBe(wrong.status);
    expect(unknown.body).toEqual(wrong.body);
    expect(wrong.headers['set-cookie']).toBeUndefined();
  });

  it('answers ERR_ACCOUNT_DEACTIVATED (403) only after the right value; a wrong one stays ERR_INVALID_CREDENTIALS', async () => {
    const { agent, userId } = await appWithUser();
    await db.update(user).set({ status: 'deactivated' }).where(eq(user.id, userId));

    const wrong = await agent.post('/api/auth/signin').send({ email: correct.email, password: wrongValue });
    const right = await agent.post('/api/auth/signin').send(correct);

    expect(wrong.status).toBe(401);
    expect(wrong.body).toEqual({ code: 'ERR_INVALID_CREDENTIALS' });
    expect(right.status).toBe(403);
    expect(right.body).toEqual({ code: 'ERR_ACCOUNT_DEACTIVATED' });
    expect(right.headers['set-cookie']).toBeUndefined();
  });

  it('answers a value longer than the sign-in maximum as ERR_INVALID_CREDENTIALS, not as a field error', async () => {
    const { agent } = await appWithUser();

    const res = await agent.post('/api/auth/signin').send({ email: correct.email, password: 'a'.repeat(300) });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ code: 'ERR_INVALID_CREDENTIALS' });
  });

  it('reports missing fields as ERR_INVALID_INPUT with fields', async () => {
    const { agent } = buildAuthApp();

    const res = await agent.post('/api/auth/signin').send({});

    expect(res.status).toBe(400);
    expect(bodyOf(res).code).toBe('ERR_INVALID_INPUT');
    expect(Object.keys(bodyOf(res).fields as object).sort()).toEqual(['email', 'password']);
  });

  it('ignores role in the body and keeps the stored role', async () => {
    const { agent } = await appWithUser();

    const res = await agent.post('/api/auth/signin').send({ ...correct, role: 'admin' });

    expect(bodyOf(res).user.role).toBe('user');
  });

  describe('LoginLog (K-25)', () => {
    it('writes a success row for a sign-in', async () => {
      const { agent, userId } = await appWithUser();

      await agent.post('/api/auth/signin').send(correct);

      const rows = await db.select().from(loginLog);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ userId, event: 'sign_in', result: 'success' });
      expect(rows[0]!.ip.length).toBeGreaterThan(0);
    });

    it('writes a failure row with the user id for a wrong value, and with a null user id for an unknown email', async () => {
      const { agent, userId } = await appWithUser();

      await agent.post('/api/auth/signin').send({ email: correct.email, password: wrongValue });
      await agent.post('/api/auth/signin').send({ email: 'nobody@example.com', password: correct.password });

      const rows = await db.select().from(loginLog).orderBy(loginLog.id);
      expect(rows.map((r) => [r.userId, r.subject, r.event, r.result])).toEqual([
        [userId, 'user', 'sign_in', 'failure'],
        [null, 'unknown_email', 'sign_in', 'failure'],
      ]);
    });

    it('writes a failure row for a deactivated account', async () => {
      const { agent, userId } = await appWithUser();
      await db.update(user).set({ status: 'deactivated' }).where(eq(user.id, userId));

      await agent.post('/api/auth/signin').send(correct);

      const rows = await db.select().from(loginLog);
      expect(rows.map((r) => [r.userId, r.result])).toEqual([[userId, 'failure']]);
    });

    it('keeps the row when its user is deleted: the user id becomes null (K-22)', async () => {
      const { agent, userId } = await appWithUser();
      await agent.post('/api/auth/signin').send(correct);

      await db.delete(user).where(eq(user.id, userId));

      const rows = await db.select().from(loginLog);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ userId: null, subject: 'user', event: 'sign_in', result: 'success' });
    });

    it('never stores the typed value, a token or the email in the log', async () => {
      const { agent } = await appWithUser();
      await agent.post('/api/auth/signin').send(correct);
      await agent.post('/api/auth/signin').send({ email: 'typo@example.com', password: wrongValue });

      const dump = JSON.stringify(await db.select().from(loginLog));

      expect(dump).not.toContain(correct.password);
      expect(dump).not.toContain(wrongValue);
      expect(dump).not.toContain('example.com');
      expect(dump).not.toContain('eyJ');
    });
  });

  describe('rate limit (K-27)', () => {
    it('allows 10 attempts per IP and answers the 11th with 429 ERR_RATE_LIMITED as JSON', async () => {
      const { agent } = buildAuthApp();
      for (let i = 0; i < 10; i += 1) {
        const res = await agent.post('/api/auth/signin').send({ email: 'nobody@example.com', password: wrongValue });
        expect(res.status).toBe(401);
      }

      const res = await agent.post('/api/auth/signin').send({ email: 'nobody@example.com', password: wrongValue });

      expect(res.status).toBe(429);
      expect(res.headers['content-type']).toMatch(/application\/json/);
      expect(res.body).toEqual({ code: 'ERR_RATE_LIMITED' });
    });

    it('counts only failed attempts: 11 successful sign-ins from one IP all pass', async () => {
      const { agent } = await appWithUser();

      for (let i = 0; i < 11; i += 1) {
        expect((await agent.post('/api/auth/signin').send(correct)).status).toBe(200);
      }
    });

    it('counts per client IP', async () => {
      const { agent } = buildAuthApp();
      for (let i = 0; i < 10; i += 1) {
        await agent.post('/api/auth/signin').set('X-Forwarded-For', '203.0.113.1').send(correct);
      }

      expect((await agent.post('/api/auth/signin').set('X-Forwarded-For', '203.0.113.1').send(correct)).status).toBe(429);
      expect((await agent.post('/api/auth/signin').set('X-Forwarded-For', '203.0.113.2').send(correct)).status).toBe(401);
    });
  });
});
