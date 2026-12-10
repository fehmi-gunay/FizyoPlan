/* eslint-disable @typescript-eslint/no-unsafe-member-access -- supertest types a response body as any; shapes are asserted below */
import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { loginLog } from '../../src/db/schema/login-log.js';
import { user } from '../../src/db/schema/user.js';
import { sessionCookie } from '../helpers/auth-app.js';
import { closeTestDb } from '../helpers/test-db.js';
import { buildAdminApp, db, makeAccount, resetAdminTables } from './helpers.js';

// KAPSAM § 4.3 K-24 (expert accounts), K-2 (admin only), K-25 (account changes are logged); docs/api/admin.md.

beforeEach(resetAdminTables);
afterAll(closeTestDb);

const newExpert = { title: 'Fzt.', firstName: 'Selin', lastName: 'Koç', email: 'selin.koc@ornek.com' };
// The injected generator (helpers.ts) hands out these values in turn
const FIRST_TEMP = 'fake-Temp-123';
const SECOND_TEMP = 'fake-Temp-223';
const FAKE_NEW = 'fake-Pass-123';

describe('admin only (K-2)', () => {
  const routes: [string, string][] = [
    ['get', '/api/admin/overview'],
    ['get', '/api/admin/users'],
    ['post', '/api/admin/experts'],
    ['get', '/api/admin/experts/1'],
    ['post', '/api/admin/experts/1/resend-password'],
    ['post', '/api/admin/experts/1/deactivate'],
    ['post', '/api/admin/experts/1/reactivate'],
    ['get', '/api/admin/login-logs'],
  ];

  it.each(routes)('%s %s: no session is 401, user and expert are 403', async (method, path) => {
    const { agent } = buildAdminApp();
    const plain = await makeAccount('user');
    const expert = await makeAccount('expert');
    const call = (cookie?: string) => {
      const req = method === 'get' ? agent.get(path) : agent.post(path).send({});
      return cookie ? req.set('Cookie', cookie) : req;
    };

    expect((await call()).status).toBe(401);
    expect((await call(plain.cookie)).body).toEqual({ code: 'ERR_FORBIDDEN' });
    expect((await call(expert.cookie)).body).toEqual({ code: 'ERR_FORBIDDEN' });
  });

  it('has no delete route for an expert (K-24)', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    const expert = await makeAccount('expert');

    for (const method of ['delete', 'put', 'patch'] as const) {
      const res = await agent[method](`/api/admin/experts/${expert.id}`).set('Cookie', admin.cookie).send({});
      expect(res.status).toBe(404);
    }
    expect(await db.select().from(user).where(eq(user.id, expert.id))).toHaveLength(1);
  });
});

describe('POST /api/admin/experts (K-24)', () => {
  it('creates an expert, emails the temporary value and logs expert_created with the admin as actor', async () => {
    const { agent, mail } = buildAdminApp();
    const admin = await makeAccount('admin', { firstName: 'Kerem', lastName: 'Aydın' });

    const res = await agent.post('/api/admin/experts').set('Cookie', admin.cookie).send(newExpert);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: 'Fzt.',
      firstName: 'Selin',
      email: 'selin.koc@ornek.com',
      role: 'expert',
      active: true,
      firstSignInPending: true,
      createdBy: { displayName: 'Kerem Aydın' },
      deactivatedBy: null,
    });
    expect(mail.sent).toHaveLength(1);
    expect(mail.sent[0]!.to).toBe(newExpert.email);
    expect(mail.sent[0]!.text.includes(FIRST_TEMP)).toBe(true);
    // Never in the answer, stored only as a hash
    expect(JSON.stringify(res.body).includes(FIRST_TEMP)).toBe(false);
    const [row] = await db.select().from(user).where(eq(user.email, newExpert.email));
    expect(row).toMatchObject({ role: 'expert', status: 'active', mustChangePassword: true, kvkkConsentAt: null });
    expect(row!.passwordHash.includes(FIRST_TEMP)).toBe(false);
    const logs = await db.select().from(loginLog).where(eq(loginLog.event, 'expert_created'));
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ userId: row!.id, actorId: admin.id, subject: 'user', result: 'success' });
  });

  it('never reads role, status or the flag from the body (K-2)', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');

    const res = await agent
      .post('/api/admin/experts')
      .set('Cookie', admin.cookie)
      .send({ ...newExpert, role: 'admin', status: 'deactivated', mustChangePassword: false, active: false });

    expect(res.status).toBe(201);
    const [row] = await db.select().from(user).where(eq(user.email, newExpert.email));
    expect(row).toMatchObject({ role: 'expert', status: 'active', mustChangePassword: true });
  });

  it('answers a bad body with ERR_INVALID_INPUT and a used email with ERR_EMAIL_EXISTS', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    const post = (body: object) => agent.post('/api/admin/experts').set('Cookie', admin.cookie).send(body);

    const bad = await post({ ...newExpert, title: 'x'.repeat(31), firstName: ' ', email: 'nope' });
    expect(bad.status).toBe(400);
    expect(bad.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { title: 'too_big', firstName: 'too_small', email: 'invalid' } });

    expect((await post(newExpert)).status).toBe(201);
    const again = await post({ ...newExpert, email: 'SELIN.KOC@ornek.com' });
    expect(again.status).toBe(409);
    expect(again.body).toEqual({ code: 'ERR_EMAIL_EXISTS' });
  });

  it('keeps the account and answers ERR_EMAIL_NOT_SENT when the email fails; resend repairs it', async () => {
    const { agent, mail } = buildAdminApp();
    const admin = await makeAccount('admin');
    const send = mail.send.bind(mail);
    mail.send = () => Promise.reject(new Error('smtp down'));

    const res = await agent.post('/api/admin/experts').set('Cookie', admin.cookie).send(newExpert);

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ code: 'ERR_EMAIL_NOT_SENT' });
    const [row] = await db.select().from(user).where(eq(user.email, newExpert.email));
    expect(row).toMatchObject({ role: 'expert', mustChangePassword: true });
    expect(await db.select().from(loginLog).where(eq(loginLog.event, 'expert_created'))).toHaveLength(1);

    // Still failing: the same answer and the stored hash stays
    const stillDown = await agent.post(`/api/admin/experts/${row!.id}/resend-password`).set('Cookie', admin.cookie);
    expect(stillDown.body).toEqual({ code: 'ERR_EMAIL_NOT_SENT' });
    const [unchanged] = await db.select().from(user).where(eq(user.id, row!.id));
    expect(unchanged!.passwordHash).toBe(row!.passwordHash);

    mail.send = send;
    const resent = await agent.post(`/api/admin/experts/${row!.id}/resend-password`).set('Cookie', admin.cookie);
    expect(resent.status).toBe(200);
    expect(resent.body).toMatchObject({ id: row!.id, firstSignInPending: true });
    // Third value handed out (create, failed resend, resend)
    const last = mail.sent.at(-1)!;
    expect(last.to).toBe(newExpert.email);
    const third = 'fake-Temp-323';
    expect(last.text.includes(third)).toBe(true);
    const signin = await agent.post('/api/auth/signin').send({ email: newExpert.email, password: third });
    expect(signin.status).toBe(200);
    // The first one never worked: it was not stored
    const old = await agent.post('/api/auth/signin').send({ email: newExpert.email, password: FIRST_TEMP });
    expect(old.status).toBe(401);
  });

  it('refuses a resend for an expert who set their own value', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    const expert = await makeAccount('expert');

    const res = await agent.post(`/api/admin/experts/${expert.id}/resend-password`).set('Cookie', admin.cookie);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ code: 'ERR_INVALID_STATE' });
  });

  it('a resend replaces the temporary value: the old one stops working', async () => {
    const { agent, mail } = buildAdminApp();
    const admin = await makeAccount('admin');
    const created = await agent.post('/api/admin/experts').set('Cookie', admin.cookie).send(newExpert);

    const resent = await agent.post(`/api/admin/experts/${created.body.id as number}/resend-password`).set('Cookie', admin.cookie);

    expect(resent.status).toBe(200);
    expect(mail.sent.at(-1)!.text.includes(SECOND_TEMP)).toBe(true);
    const resentLog = await db.select().from(loginLog).where(eq(loginLog.event, 'expert_password_resent'));
    expect(resentLog).toHaveLength(1);
    expect(resentLog[0]).toMatchObject({ userId: created.body.id as number, actorId: admin.id });
    expect((await agent.post('/api/auth/signin').send({ email: newExpert.email, password: FIRST_TEMP })).status).toBe(401);
    expect((await agent.post('/api/auth/signin').send({ email: newExpert.email, password: SECOND_TEMP })).status).toBe(200);
  });
});

describe('first sign-in: temporary value (K-24, AU-5)', () => {
  async function createdExpert() {
    const app = buildAdminApp();
    const admin = await makeAccount('admin');
    await app.agent.post('/api/admin/experts').set('Cookie', admin.cookie).send(newExpert);
    const signin = await app.agent.post('/api/auth/signin').send({ email: newExpert.email, password: FIRST_TEMP });
    return { ...app, admin, cookie: sessionCookie(signin), signin };
  }

  it('signs in, shows mustChangePassword and closes every route but three until it is replaced', async () => {
    const { agent, cookie, signin } = await createdExpert();

    expect(signin.status).toBe(200);
    expect(signin.body).toMatchObject({ user: { role: 'expert', title: 'Fzt.', mustChangePassword: true } });
    const me = await agent.get('/api/auth/me').set('Cookie', cookie);
    expect(me.body).toMatchObject({ user: { mustChangePassword: true, title: 'Fzt.' } });

    const blocked = await agent.get('/api/probe/any').set('Cookie', cookie);
    expect(blocked.status).toBe(403);
    expect(blocked.body).toEqual({ code: 'ERR_PASSWORD_CHANGE_REQUIRED' });
    const adminRoute = await agent.get('/api/admin/overview').set('Cookie', cookie);
    expect(adminRoute.body).toEqual({ code: 'ERR_PASSWORD_CHANGE_REQUIRED' });

    // Sign-out is open too
    expect((await agent.post('/api/auth/signout').set('Cookie', cookie)).status).toBe(204);
  });

  it('refuses the temporary value as the new one, accepts another, then opens the gate', async () => {
    const { agent, cookie } = await createdExpert();
    const set = (value: unknown) => agent.post('/api/auth/password').set('Cookie', cookie).send({ newPassword: value });

    expect((await set(FIRST_TEMP)).body).toEqual({ code: 'ERR_PASSWORD_SAME_AS_TEMPORARY' });
    const weak = await set('fake-1');
    expect(weak.status).toBe(400);
    expect(weak.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { newPassword: 'too_small' } });
    expect((await set(undefined)).body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { newPassword: 'required' } });

    const ok = await set(FAKE_NEW);
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ mustChangePassword: false });

    // A new session cookie is set; the old one ended (session version + 1)
    const newCookie = sessionCookie(ok);
    expect((await agent.get('/api/probe/any').set('Cookie', newCookie)).status).toBe(200);
    expect((await agent.get('/api/probe/any').set('Cookie', cookie)).status).toBe(401);
    const [row] = await db.select().from(user).where(eq(user.email, newExpert.email));
    expect(row!.mustChangePassword).toBe(false);
    expect(await db.select().from(loginLog).where(eq(loginLog.event, 'password_set'))).toHaveLength(1);

    // The flag is already false: the page sends the user away
    const again = await agent.post('/api/auth/password').set('Cookie', newCookie).send({ newPassword: 'fake-Other-456' });
    expect(again.status).toBe(409);
    expect(again.body).toEqual({ code: 'ERR_INVALID_STATE' });
    expect((await agent.post('/api/auth/signin').send({ email: newExpert.email, password: FAKE_NEW })).status).toBe(200);
  });

  it('needs a session', async () => {
    const { agent } = buildAdminApp();
    expect((await agent.post('/api/auth/password').send({ newPassword: FAKE_NEW })).status).toBe(401);
  });
});

describe('deactivate and reactivate (K-24)', () => {
  it('deactivating ends the sessions at once, blocks sign-in and is logged; reactivating restores it', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin', { firstName: 'Kerem', lastName: 'Aydın' });
    const expert = await makeAccount('expert', { title: 'Fzt.' });
    expect((await agent.get('/api/probe/any').set('Cookie', expert.cookie)).status).toBe(200);

    const closed = await agent.post(`/api/admin/experts/${expert.id}/deactivate`).set('Cookie', admin.cookie);

    expect(closed.status).toBe(200);
    expect(closed.body).toMatchObject({ active: false, deactivatedBy: { displayName: 'Kerem Aydın' } });
    expect((await agent.get('/api/probe/any').set('Cookie', expert.cookie)).status).toBe(401);
    const signin = await agent.post('/api/auth/signin').send({ email: expert.email, password: expert.credential });
    expect(signin.body).toEqual({ code: 'ERR_ACCOUNT_DEACTIVATED' });
    const twice = await agent.post(`/api/admin/experts/${expert.id}/deactivate`).set('Cookie', admin.cookie);
    expect(twice.body).toEqual({ code: 'ERR_INVALID_STATE' });
    // The row is still there (never deleted)
    expect(await db.select().from(user).where(eq(user.id, expert.id))).toHaveLength(1);

    const opened = await agent.post(`/api/admin/experts/${expert.id}/reactivate`).set('Cookie', admin.cookie);
    expect(opened.status).toBe(200);
    expect(opened.body).toMatchObject({ active: true, deactivatedBy: null, deactivatedAt: null });
    expect((await agent.post('/api/auth/signin').send({ email: expert.email, password: expert.credential })).status).toBe(200);
    expect((await agent.post(`/api/admin/experts/${expert.id}/reactivate`).set('Cookie', admin.cookie)).body).toEqual({
      code: 'ERR_INVALID_STATE',
    });

    const events = (await db.select().from(loginLog).where(eq(loginLog.userId, expert.id))).filter((r) => r.event.startsWith('expert_'));
    expect(events.map((r) => [r.event, r.actorId])).toEqual([
      ['expert_deactivated', admin.id],
      ['expert_reactivated', admin.id],
    ]);
  });

  it('answers ERR_NOT_FOUND for an unknown id and for an account that is not an expert', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    const plain = await makeAccount('user');

    for (const id of [999999, plain.id, admin.id]) {
      expect((await agent.get(`/api/admin/experts/${id}`).set('Cookie', admin.cookie)).body).toEqual({ code: 'ERR_NOT_FOUND' });
      for (const action of ['deactivate', 'reactivate', 'resend-password']) {
        const res = await agent.post(`/api/admin/experts/${id}/${action}`).set('Cookie', admin.cookie);
        expect(res.body).toEqual({ code: 'ERR_NOT_FOUND' });
      }
    }
    expect((await agent.get('/api/admin/experts/abc').set('Cookie', admin.cookie)).status).toBe(400);
  });
});
