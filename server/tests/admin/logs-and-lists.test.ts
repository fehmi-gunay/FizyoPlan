/* eslint-disable @typescript-eslint/no-unsafe-member-access -- supertest types a response body as any; shapes are asserted below */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { exercise, exerciseVersion } from '../../src/db/schema/exercise.js';
import { loginLog } from '../../src/db/schema/login-log.js';
import { sessionCookie } from '../helpers/auth-app.js';
import { closeTestDb } from '../helpers/test-db.js';
import { buildAdminApp, db, FIXED_NOW, makeAccount, resetAdminTables } from './helpers.js';

// KAPSAM § 4.3 K-25 (sign-in log: reasons, actor, 1 year), K-24 gate, § 8 (no health data in the user list).

beforeEach(resetAdminTables);
afterAll(closeTestDb);

const DAY = 24 * 60 * 60 * 1000;

interface LogItem {
  event: string;
  result: string;
  failureReason: string | null;
  subject: string;
  user: { displayName: string; role: string } | null;
  actor: { displayName: string } | null;
}

describe('the gate (K-24)', () => {
  it('closes every route but /auth/me, /auth/password and sign-out while a temporary value stands', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin', { mustChangePassword: true });
    const expert = await makeAccount('expert', { mustChangePassword: true });
    const plain = await makeAccount('user', { mustChangePassword: true });

    for (const who of [admin, expert, plain]) {
      for (const path of ['/api/probe/any', '/api/admin/overview', '/api/admin/users', '/api/admin/login-logs']) {
        const res = await agent.get(path).set('Cookie', who.cookie);
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ code: 'ERR_PASSWORD_CHANGE_REQUIRED' });
      }
      expect((await agent.get('/api/auth/me').set('Cookie', who.cookie)).status).toBe(200);
    }
    // Not even the role check comes first: an expert is told to change the value, not "forbidden"
    const post = await agent.post('/api/admin/experts').set('Cookie', expert.cookie).send({});
    expect(post.body).toEqual({ code: 'ERR_PASSWORD_CHANGE_REQUIRED' });
    // The three open routes: me (above), password and sign-out
    expect((await agent.post('/api/auth/password').set('Cookie', admin.cookie).send({ newPassword: 'fake-Pass-123' })).status).toBe(200);
    expect((await agent.post('/api/auth/signout').set('Cookie', expert.cookie)).status).toBe(204);
  });

  it('is open again once the flag is false', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    expect((await agent.get('/api/admin/overview').set('Cookie', admin.cookie)).status).toBe(200);
  });
});

describe('GET /api/admin/login-logs (K-25)', () => {
  it('writes failure reasons for unknown account, wrong value, closed account and rate limit', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    const closed = await makeAccount('expert', { status: 'deactivated' });
    const plain = await makeAccount('user');
    const post = (email: string, password: string) => agent.post('/api/auth/signin').send({ email, password });

    await post('nobody@example.com', 'fake-Pass-123');
    await post(plain.email, 'fake-Wrong-123');
    await post(closed.email, closed.credential);
    for (let i = 0; i < 12; i += 1) await post('nobody@example.com', 'fake-Pass-123');

    const res = await agent.get('/api/admin/login-logs?pageSize=50&result=failure').set('Cookie', admin.cookie);

    expect(res.status).toBe(200);
    const reasons = (res.body.items as LogItem[]).map((item) => item.failureReason);
    expect(reasons).toContain('unknown_account');
    expect(reasons).toContain('wrong_password');
    expect(reasons).toContain('account_closed');
    expect(reasons).toContain('rate_limited');
    const wrong = (res.body.items as LogItem[]).find((item) => item.failureReason === 'wrong_password')!;
    expect(wrong).toMatchObject({ event: 'sign_in', result: 'failure', subject: 'user', actor: null });
    const unknown = (res.body.items as LogItem[]).find((item) => item.failureReason === 'unknown_account')!;
    expect(unknown).toMatchObject({ subject: 'unknown_email', user: null });
    expect(res.body.summary.failureCount).toBe(res.body.total);
  });

  it('shows expert-account events with the acting admin and the title in the name', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin', { firstName: 'Kerem', lastName: 'Aydın' });
    await agent
      .post('/api/admin/experts')
      .set('Cookie', admin.cookie)
      .send({ title: 'Fzt.', firstName: 'Selin', lastName: 'Koç', email: 'selin.koc@ornek.com' });

    const res = await agent.get('/api/admin/login-logs?event=expert_created').set('Cookie', admin.cookie);

    expect(res.body.items).toHaveLength(1);
    expect((res.body.items as LogItem[])[0]).toMatchObject({
      event: 'expert_created',
      result: 'success',
      failureReason: null,
      user: { displayName: 'Fzt. Selin Koç', role: 'expert' },
      actor: { displayName: 'Kerem Aydın' },
    });
  });

  it('filters by name, event, result and day range (Europe/Istanbul days, both ends included)', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    const plain = await makeAccount('user', { firstName: 'Ayşe', lastName: 'Yılmaz' });
    // FIXED_NOW is 2027-03-15 10:00 UTC = 13:00 Istanbul
    const at = (offsetDays: number) => new Date(FIXED_NOW.getTime() - offsetDays * DAY);
    await db.insert(loginLog).values([
      { userId: plain.id, subject: 'user', event: 'sign_in', result: 'success', ip: '1.1.1.1', createdAt: at(0) },
      { userId: plain.id, subject: 'user', event: 'sign_out', result: 'success', ip: '1.1.1.1', createdAt: at(2) },
      { userId: plain.id, subject: 'user', event: 'sign_in', result: 'failure', failureReason: 'wrong_password', ip: '1.1.1.1', createdAt: at(10) },
    ]);
    const get = (query: string) => agent.get(`/api/admin/login-logs?${query}`).set('Cookie', admin.cookie);

    // Default: the last 7 days up to today
    const def = await get('');
    expect(def.body.summary).toMatchObject({ from: '2027-03-09', to: '2027-03-15' });
    expect(def.body.total).toBe(2);
    expect((await get('from=2027-03-01&to=2027-03-15')).body.total).toBe(3);
    expect((await get('from=2027-03-05&to=2027-03-05')).body.total).toBe(1);
    expect((await get('q=ayş&from=2027-03-01')).body.total).toBe(3);
    expect((await get('q=nobody&from=2027-03-01')).body.total).toBe(0);
    const failures = await get('from=2027-03-01&event=sign_in&result=success');
    expect(failures.body.total).toBe(1);
    // The failure chip ignores `result`
    expect(failures.body.summary.failureCount).toBe(1);
    const bad = await get('from=2027-03-10&to=2027-03-01');
    expect(bad.status).toBe(400);
    expect(bad.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { to: 'invalid' } });
    const oldest = await get('from=2027-03-01&order=asc');
    expect((oldest.body.items as { at: string }[])[0]!.at < (oldest.body.items as { at: string }[])[2]!.at).toBe(true);
  });

  it('deletes rows older than 1 year when the log is read (retention)', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    const plain = await makeAccount('user');
    await db.insert(loginLog).values([
      { userId: plain.id, subject: 'user', event: 'sign_in', result: 'success', ip: '1.1.1.1', createdAt: new Date(FIXED_NOW.getTime() - 366 * DAY) },
      { userId: plain.id, subject: 'user', event: 'sign_in', result: 'success', ip: '1.1.1.1', createdAt: new Date(FIXED_NOW.getTime() - 364 * DAY) },
    ]);

    await agent.get('/api/admin/login-logs').set('Cookie', admin.cookie);

    const left = await db.select().from(loginLog);
    expect(left).toHaveLength(1);
    expect(left[0]!.createdAt.getTime()).toBe(FIXED_NOW.getTime() - 364 * DAY);
  });

  it('logs the first-sign-in value and a reset request with the new events', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin', { mustChangePassword: true });
    const signin = await agent.post('/api/auth/signin').send({ email: admin.email, password: admin.credential });
    await agent.post('/api/auth/password').set('Cookie', sessionCookie(signin)).send({ newPassword: 'fake-Pass-123' });
    const events = (await db.select().from(loginLog)).map((row) => row.event);
    expect(events).toEqual(['sign_in', 'password_set']);
  });
});

describe('GET /api/admin/users and /overview (§ 8)', () => {
  it('shows account fields only: the exact key list, no health data, no hash', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    await makeAccount('user');
    await makeAccount('expert', { title: 'Fzt.' });

    const res = await agent.get('/api/admin/users').set('Cookie', admin.cookie);

    expect(res.status).toBe(200);
    expect(Object.keys(res.body as object).sort()).toEqual(['items', 'page', 'pageSize', 'summary', 'total']);
    for (const item of res.body.items as object[]) {
      expect(Object.keys(item).sort()).toEqual([
        'active',
        'createdAt',
        'email',
        'firstName',
        'firstSignInPending',
        'id',
        'lastName',
        'lastSignInAt',
        'role',
        'title',
      ]);
    }
    expect(res.body.summary).toEqual({ total: 3, users: 1, experts: 1, admins: 1 });
  });

  it('filters by role and account, searches by name, sorts and pages', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    await makeAccount('expert', { firstName: 'Zeynep', lastName: 'Acar' });
    await makeAccount('expert', { firstName: 'Ali', lastName: 'Zorlu', status: 'deactivated' });
    await makeAccount('user', { firstName: 'Can', lastName: 'Bal' });
    const get = (query: string) => agent.get(`/api/admin/users?${query}`).set('Cookie', admin.cookie);

    expect((await get('role=expert')).body.total).toBe(2);
    expect((await get('role=expert&account=closed')).body.items).toHaveLength(1);
    expect((await get('q=zey')).body.total).toBe(1);
    // A search text is matched literally: % matches nothing
    expect((await get('q=%25')).body.total).toBe(0);
    const byName = await get('sort=name&order=asc');
    expect((byName.body.items as { lastName: string }[]).map((i) => i.lastName).slice(0, 2)).toEqual(['Acar', 'Bal']);
    const page = await get('pageSize=2&page=2&sort=name&order=asc');
    expect(page.body.items).toHaveLength(2);
    expect(page.body.total).toBe(4);
    expect((await get('pageSize=51')).status).toBe(400);
  });

  it('counts accounts, plans and exercises on the overview', async () => {
    const { agent } = buildAdminApp();
    const admin = await makeAccount('admin');
    await makeAccount('user');
    await makeAccount('user');
    await makeAccount('expert');
    const [a, b] = (await db.insert(exercise).values([{ createdAt: FIXED_NOW }, { createdAt: FIXED_NOW }]).$returningId()) as { id: number }[];
    const version = (exerciseId: number, v: number, approved: boolean) => ({
      exerciseId,
      version: v,
      name: 'x',
      description: 'x',
      steps: 'x',
      videoUrl: 'https://example.com/x',
      region: 'neck' as const,
      difficulty: 'easy' as const,
      contraindications: [],
      setsMin: 1,
      setsMax: 2,
      repsMin: 1,
      repsMax: 2,
      durationMin: 1,
      durationMax: 2,
      approved,
      createdAt: FIXED_NOW,
    });
    // Exercise a: v1 approved, v2 (current) awaiting; exercise b: v1 approved
    await db.insert(exerciseVersion).values([version(a!.id, 1, true), version(a!.id, 2, false), version(b!.id, 1, true)]);

    const res = await agent.get('/api/admin/overview').set('Cookie', admin.cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      today: '2027-03-15',
      accounts: { users: 2, experts: 1, admins: 1 },
      plans: { active: 0, suspended: 0, pendingApproval: 0 },
      plansToday: { count: 0, lastCreatedAt: null },
      exercises: { approved: 1, pending: 1 },
    });
  });
});
