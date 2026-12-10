import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { loginLog } from '../../src/db/schema/login-log.js';
import { user } from '../../src/db/schema/user.js';
import { bodyOf, buildAuthApp, db, resetAuthTables, sessionCookie, validSignup } from '../helpers/auth-app.js';
import { closeTestDb } from '../helpers/test-db.js';

// KAPSAM § 4.3 K-1: sign-up rules. The tests of the credential rule itself are in signup-rule.test.ts.

beforeEach(resetAuthTables);
afterAll(closeTestDb);

describe('POST /api/auth/signup', () => {
  it('creates the user, answers 201 with the public user only and signs the user in', async () => {
    const { agent } = buildAuthApp();

    const res = await agent.post('/api/auth/signup').send(validSignup);

    expect(res.status).toBe(201);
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
    const me = await agent.get('/api/auth/me').set('Cookie', sessionCookie(res));
    expect(me.status).toBe(200);
  });

  it('sets an httpOnly, Secure, SameSite=Strict cookie on /api for 7 days', async () => {
    const { agent } = buildAuthApp();

    const res = await agent.post('/api/auth/signup').send(validSignup);

    const cookie = (res.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('fp_session='))!;
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Path=/api');
    expect(cookie).toContain(`Max-Age=${7 * 24 * 3600}`);
  });

  it('stores a bcrypt hash, never the plain value, and the consent time', async () => {
    const { agent } = buildAuthApp();
    await agent.post('/api/auth/signup').send(validSignup);

    const [row] = await db.select().from(user);

    expect(row!.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(row!.passwordHash).not.toContain(validSignup.password);
    expect(row!.kvkkConsentAt!.toISOString()).toBe('2027-03-15T10:00:00.000Z');
    expect(row!.sessionVersion).toBe(0);
  });

  it('ignores role, status, userId and version fields in the body (K-2)', async () => {
    const { agent } = buildAuthApp();

    const res = await agent
      .post('/api/auth/signup')
      .send({ ...validSignup, role: 'admin', status: 'deactivated', id: 99, userId: 99, sessionVersion: 50, approved: true });

    expect(res.status).toBe(201);
    expect(bodyOf(res).user.role).toBe('user');
    const [row] = await db.select().from(user);
    expect(row).toMatchObject({ role: 'user', status: 'active', sessionVersion: 0 });
    expect(row!.id).not.toBe(99);
  });

  it('stores the email trimmed and lower-case and refuses the same email in another case (409)', async () => {
    const { agent } = buildAuthApp();
    const first = await agent.post('/api/auth/signup').send({ ...validSignup, email: '  Ayse@Example.COM ' });
    expect(bodyOf(first).user.email).toBe('ayse@example.com');

    const second = await agent.post('/api/auth/signup').send({ ...validSignup, email: 'AYSE@example.com' });

    expect(second.status).toBe(409);
    expect(second.body).toEqual({ code: 'ERR_EMAIL_EXISTS' });
  });

  it('writes a successful sign_in LoginLog row with the IP', async () => {
    const { agent } = buildAuthApp();
    await agent.post('/api/auth/signup').send(validSignup);

    const rows = await db.select().from(loginLog);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ event: 'sign_in', result: 'success' });
    expect(rows[0]!.ip.length).toBeGreaterThan(0);
  });

  it('allows 30 attempts per IP and answers the 31st with 429 ERR_RATE_LIMITED as JSON (K-27)', async () => {
    const { agent } = buildAuthApp();
    for (let i = 0; i < 30; i += 1) {
      expect((await agent.post('/api/auth/signup').send({})).status).toBe(400);
    }

    const res = await agent.post('/api/auth/signup').send({});

    expect(res.status).toBe(429);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ code: 'ERR_RATE_LIMITED' });
  });

  describe('age (18 or older, Istanbul day)', () => {
    it('accepts someone who turns 18 today', async () => {
      const { agent } = buildAuthApp();
      const res = await agent.post('/api/auth/signup').send({ ...validSignup, birthDate: '2009-03-15' });
      expect(res.status).toBe(201);
    });

    it('refuses someone who turns 18 tomorrow with ERR_AGE_RESTRICTED', async () => {
      const { agent } = buildAuthApp();
      const res = await agent.post('/api/auth/signup').send({ ...validSignup, birthDate: '2009-03-16' });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ code: 'ERR_AGE_RESTRICTED' });
    });

    it('uses the Istanbul day: 21:30 UTC is already the next day there', async () => {
      const { agent } = buildAuthApp(() => new Date('2027-03-14T21:30:00Z'));
      const res = await agent.post('/api/auth/signup').send({ ...validSignup, birthDate: '2009-03-15' });
      expect(res.status).toBe(201);
    });

    it('refuses an impossible date, a future date and an age over 100 as invalid input', async () => {
      const { agent } = buildAuthApp();
      for (const birthDate of ['1990-02-30', '2030-01-01', '1900-01-01', '20-05-1990']) {
        const res = await agent.post('/api/auth/signup').send({ ...validSignup, birthDate });
        expect(res.status).toBe(400);
        expect(bodyOf(res).code).toBe('ERR_INVALID_INPUT');
        expect(Object.keys(bodyOf(res).fields as object)).toEqual(['birthDate']);
      }
    });
  });

  describe('required fields and limits', () => {
    it('reports every missing field as required', async () => {
      const { agent } = buildAuthApp();
      const res = await agent.post('/api/auth/signup').send({});
      expect(res.status).toBe(400);
      const fields = bodyOf(res).fields;
      expect(Object.keys(fields).sort()).toEqual(
        ['birthDate', 'email', 'firstName', 'kvkkConsent', 'lastName', 'password'].sort(),
      );
      expect(new Set(Object.values(fields))).toEqual(new Set(['required']));
    });

    it('requires KVKK consent to be exactly true', async () => {
      const { agent } = buildAuthApp();
      for (const kvkkConsent of [false, 'true', 1]) {
        const res = await agent.post('/api/auth/signup').send({ ...validSignup, kvkkConsent });
        expect(res.status).toBe(400);
        expect(bodyOf(res).fields).toEqual({ kvkkConsent: 'invalid' });
      }
      expect(await db.select().from(user)).toHaveLength(0);
    });

    it('limits names to 1-50 characters and the email to 254', async () => {
      const { agent } = buildAuthApp();
      const res = await agent
        .post('/api/auth/signup')
        .send({ ...validSignup, firstName: ' ', lastName: 'x'.repeat(51), email: `${'a'.repeat(250)}@example.com` });
      expect(bodyOf(res).fields).toEqual({ firstName: 'too_small', lastName: 'too_big', email: 'too_big' });
    });

    it('refuses an invalid email', async () => {
      const { agent } = buildAuthApp();
      const res = await agent.post('/api/auth/signup').send({ ...validSignup, email: 'not-an-email' });
      expect(bodyOf(res).fields).toEqual({ email: 'invalid' });
    });
  });
});
