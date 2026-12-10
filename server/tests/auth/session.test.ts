import { eq } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../../src/config/env.js';
import { loginLog } from '../../src/db/schema/login-log.js';
import { user } from '../../src/db/schema/user.js';
import { bodyOf, buildAuthApp, db, resetAuthTables, sessionCookie, validSignup } from '../helpers/auth-app.js';
import { closeTestDb } from '../helpers/test-db.js';

// KAPSAM § 4.3 K-2: every protected request needs a valid, time-limited session; roles; sign-out.

beforeEach(resetAuthTables);
afterAll(closeTestDb);

async function signedUp() {
  const app = buildAuthApp();
  const res = await app.agent.post('/api/auth/signup').send(validSignup);
  const userId = bodyOf(res).user.id;
  return { ...app, userId, cookie: sessionCookie(res) };
}

function tokenFor(userId: number, sv: number, options: jwt.SignOptions = {}, secret = env.JWT_SECRET) {
  return `fp_session=${jwt.sign({ sub: String(userId), sv }, secret, { expiresIn: 3600, ...options })}`;
}

describe('requireAuth', () => {
  it('lets a valid session through', async () => {
    const { agent, cookie } = await signedUp();

    expect((await agent.get('/api/probe/any').set('Cookie', cookie)).status).toBe(200);
  });

  it('answers ERR_UNAUTHENTICATED (401) without a cookie', async () => {
    const { agent } = buildAuthApp();

    const res = await agent.get('/api/probe/any');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ code: 'ERR_UNAUTHENTICATED' });
  });

  it('refuses garbage, a token signed with another secret, an expired token and an unsigned token', async () => {
    const { agent, userId } = await signedUp();
    const bad = [
      'fp_session=not-a-token',
      tokenFor(userId, 0, {}, 'another-secret-that-is-long-enough-1234567890'),
      tokenFor(userId, 0, { expiresIn: -10 }),
      // the right secret but another algorithm: only HS256 is accepted
      tokenFor(userId, 0, { algorithm: 'HS512' }),
      `fp_session=${jwt.sign({ sub: String(userId), sv: 0 }, '', { algorithm: 'none' })}`,
    ];

    for (const cookie of bad) {
      const res = await agent.get('/api/probe/any').set('Cookie', cookie);
      expect(res.status).toBe(401);
      expect(res.body).toEqual({ code: 'ERR_UNAUTHENTICATED' });
    }
  });

  it('refuses a token of a user that does not exist', async () => {
    const { agent, userId } = await signedUp();

    const res = await agent.get('/api/probe/any').set('Cookie', tokenFor(userId + 1000, 0));

    expect(res.status).toBe(401);
  });

  it('refuses a token older than the session version (sessions end when the version is raised)', async () => {
    const { agent, userId, cookie } = await signedUp();
    await db.update(user).set({ sessionVersion: 1 }).where(eq(user.id, userId));

    expect((await agent.get('/api/probe/any').set('Cookie', cookie)).status).toBe(401);
    expect((await agent.get('/api/probe/any').set('Cookie', tokenFor(userId, 1))).status).toBe(200);
  });

  it('refuses a deactivated account even with a valid token', async () => {
    const { agent, userId, cookie } = await signedUp();
    await db.update(user).set({ status: 'deactivated' }).where(eq(user.id, userId));

    const res = await agent.get('/api/probe/any').set('Cookie', cookie);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ code: 'ERR_UNAUTHENTICATED' });
  });
});

describe('requireRole', () => {
  it('answers ERR_FORBIDDEN (403) to a role that is not allowed', async () => {
    const { agent, cookie } = await signedUp();

    const res = await agent.get('/api/probe/expert').set('Cookie', cookie);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ code: 'ERR_FORBIDDEN' });
  });

  it('lets the listed roles through and keeps admin routes admin-only', async () => {
    const { agent, userId, cookie } = await signedUp();

    await db.update(user).set({ role: 'expert' }).where(eq(user.id, userId));
    expect((await agent.get('/api/probe/expert').set('Cookie', cookie)).status).toBe(200);
    expect((await agent.get('/api/probe/admin').set('Cookie', cookie)).status).toBe(403);

    await db.update(user).set({ role: 'admin' }).where(eq(user.id, userId));
    expect((await agent.get('/api/probe/admin').set('Cookie', cookie)).status).toBe(200);
  });

  it('answers 401, not 403, when there is no session', async () => {
    const { agent } = buildAuthApp();

    expect((await agent.get('/api/probe/admin')).status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the public user of the session', async () => {
    const { agent, cookie } = await signedUp();

    const res = await agent.get('/api/auth/me').set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: {
        id: expect.any(Number) as number,
        firstName: 'Ayşe',
        lastName: 'Yılmaz',
        email: 'ayse@example.com',
        role: 'user',
        title: null,
        mustChangePassword: false,
      },
    });
  });

  it('answers ERR_UNAUTHENTICATED without a session', async () => {
    const { agent } = buildAuthApp();

    const res = await agent.get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ code: 'ERR_UNAUTHENTICATED' });
  });
});

describe('POST /api/auth/signout', () => {
  it('answers 204, clears the cookie and ends the token everywhere', async () => {
    const { agent, cookie } = await signedUp();

    const res = await agent.post('/api/auth/signout').set('Cookie', cookie);

    expect(res.status).toBe(204);
    const cleared = (res.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('fp_session='))!;
    expect(cleared).toMatch(/^fp_session=;/);
    expect(cleared).toContain('Path=/api');
    expect((await agent.get('/api/auth/me').set('Cookie', cookie)).status).toBe(401);
  });

  it('writes a sign_out LoginLog row for a valid session', async () => {
    const { agent, userId, cookie } = await signedUp();

    await agent.post('/api/auth/signout').set('Cookie', cookie);

    const rows = await db.select().from(loginLog).where(eq(loginLog.event, 'sign_out'));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId, result: 'success' });
  });

  it('answers 204 without a session and writes nothing', async () => {
    const { agent } = buildAuthApp();

    const res = await agent.post('/api/auth/signout');

    expect(res.status).toBe(204);
    expect(await db.select().from(loginLog)).toHaveLength(0);
  });
});
