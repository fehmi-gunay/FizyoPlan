import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loginLog } from '../../src/db/schema/login-log.js';
import { passwordResetCode } from '../../src/db/schema/password-reset.js';
import { user } from '../../src/db/schema/user.js';
import * as resetCode from '../../src/password-reset/reset-code.js';
import { FakeMailSender } from '../../src/mail/index.js';
import { closeTestDb } from '../helpers/test-db.js';
import {
  bodyOf,
  buildResetApp,
  codeOf,
  db,
  lastCode,
  newCredential,
  otherThan,
  resetTables,
  sessionCookie,
  signupBody,
} from './helpers.js';

// KAPSAM § 4.3 K-23 (🧪), K-25, K-27: password reset by a 6-digit emailed code.

beforeEach(resetTables);
afterAll(closeTestDb);

const EMAIL = signupBody.email;

async function signUp(app: ReturnType<typeof buildResetApp>) {
  const res = await app.agent.post('/api/auth/signup').send(signupBody);
  expect(res.status).toBe(201);
  app.mail.sent.length = 0;
  return sessionCookie(res);
}

async function requestCode(app: ReturnType<typeof buildResetApp>, email = EMAIL) {
  const res = await app.agent.post('/api/password-reset/request').send({ email });
  expect(res.status).toBe(200);
  return res;
}

function confirm(app: ReturnType<typeof buildResetApp>, code: string, password = newCredential(), email = EMAIL) {
  return app.agent.post('/api/password-reset/confirm').send({ email, code, password });
}

describe('POST /api/password-reset/request', () => {
  it('emails a 6-digit code, answers resendAfterSeconds 60 and stores only a hash', async () => {
    const app = buildResetApp();
    await signUp(app);

    const res = await requestCode(app);

    expect(res.body).toEqual({ resendAfterSeconds: 60 });
    const code = await lastCode(app.mail);
    expect(code).toMatch(/^\d{6}$/);
    expect(app.mail.sent[0]!.to).toBe(EMAIL);
    const [row] = await db.select().from(passwordResetCode);
    expect(row!.codeHash).not.toContain(code);
    expect(row!.emailKey).not.toContain(EMAIL);
    expect(row!.expiresAt.toISOString()).toBe('2027-03-15T10:15:00.000Z');
  });

  it('answers the same for an unknown email, with a record but no mail', async () => {
    const app = buildResetApp();
    await signUp(app);
    const known = await requestCode(app);
    const unknown = await requestCode(app, 'nobody@example.com');

    expect(unknown.status).toBe(known.status);
    expect(unknown.body).toEqual(known.body);
    expect(app.mail.sent).toHaveLength(1);
    expect(await db.select().from(passwordResetCode)).toHaveLength(2);
  });

  it('answers the same for a deactivated account, with no mail', async () => {
    const app = buildResetApp();
    await signUp(app);
    await db.update(user).set({ status: 'deactivated' }).where(eq(user.email, EMAIL));

    const res = await requestCode(app);

    expect(res.body).toEqual({ resendAfterSeconds: 60 });
    expect(app.mail.sent).toHaveLength(0);
  });

  it('sends no new code within 60 seconds and a new one after, which makes the older one invalid', async () => {
    const app = buildResetApp();
    await signUp(app);
    await requestCode(app);
    const first = await lastCode(app.mail);

    app.clock.advance(59_000);
    const early = await requestCode(app);
    expect(early.body).toEqual({ resendAfterSeconds: 60 });
    await new Promise((r) => setTimeout(r, 50));
    expect(app.mail.sent).toHaveLength(1);

    app.clock.advance(1_000);
    await requestCode(app);
    await vi.waitFor(() => expect(app.mail.sent).toHaveLength(2));
    const second = await lastCode(app.mail);

    // The older code is answered as invalid (not "wrong"), the new one works
    expect(codeOf(await confirm(app, first))).toBe('ERR_RESET_CODE_INVALID');
    expect((await confirm(app, second)).status).toBe(200);
  });

  it('answers every replaced code as invalid, not only the last one (A, B, C then A)', async () => {
    const app = buildResetApp();
    await signUp(app);
    const codes: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      await requestCode(app);
      await vi.waitFor(() => expect(app.mail.sent).toHaveLength(i + 1));
      codes.push(await lastCode(app.mail));
      app.clock.advance(60_000);
    }

    expect(codeOf(await confirm(app, codes[0]!))).toBe('ERR_RESET_CODE_INVALID');
    expect(codeOf(await confirm(app, codes[1]!))).toBe('ERR_RESET_CODE_INVALID');
    expect((await confirm(app, codes[2]!)).status).toBe(200);
  });

  it('never hands out a code equal to a replaced or the current one', async () => {
    const app = buildResetApp();
    await signUp(app);
    const sequence = ['111111', '111111', '222222'];
    const spy = vi.spyOn(resetCode, 'generateCode').mockImplementation(() => sequence.shift()!);
    await requestCode(app);
    app.clock.advance(60_000);
    await requestCode(app);
    spy.mockRestore();

    await vi.waitFor(() => expect(app.mail.sent).toHaveLength(2));
    expect(app.mail.sent.map((m) => /\b(\d{6})\b/.exec(m.text)![1])).toEqual(['111111', '222222']);
  });

  it('answers a second confirm at the same moment as invalid and logs it', async () => {
    const app = buildResetApp();
    await signUp(app);
    await requestCode(app);
    const code = await lastCode(app.mail);

    const [a, b] = await Promise.all([confirm(app, code), confirm(app, code)]);

    expect([a.status, b.status].sort()).toEqual([200, 400]);
    const failures = await db.select().from(loginLog).where(eq(loginLog.result, 'failure'));
    expect(failures).toHaveLength(1);
  });

  it('still answers 200 when the mail cannot be sent, and logs no address', async () => {
    const lines: string[] = [];
    const spy = vi.spyOn(console, 'log').mockImplementation((line: unknown) => void lines.push(String(line)));
    const failing = Object.assign(new FakeMailSender(), { send: () => Promise.reject(new Error(`boom ${EMAIL}`)) });
    const app = buildResetApp(undefined, failing);
    await app.agent.post('/api/auth/signup').send(signupBody);
    await app.agent.post('/api/password-reset/request').send({ email: EMAIL }).expect(200);
    await vi.waitFor(() => expect(lines.length).toBeGreaterThanOrEqual(2));
    spy.mockRestore();

    expect(lines.join('\n')).not.toContain(EMAIL);
    expect(lines.join('\n')).not.toContain('example.com');
  });

  it('validates the email (ERR_INVALID_INPUT with field names only)', async () => {
    const app = buildResetApp();

    const missing = await app.agent.post('/api/password-reset/request').send({});
    const bad = await app.agent.post('/api/password-reset/request').send({ email: 'nope' });

    expect(missing.status).toBe(400);
    expect(bodyOf(missing)).toEqual({ code: 'ERR_INVALID_INPUT', fields: { email: 'required' } });
    expect(bodyOf(bad).fields).toEqual({ email: 'invalid' });
  });
});

describe('POST /api/password-reset/confirm', () => {
  it('sets the new password, ends older sessions, clears must-change, logs the reset and signs in', async () => {
    const app = buildResetApp();
    const oldCookie = await signUp(app);
    await db.update(user).set({ mustChangePassword: true }).where(eq(user.email, EMAIL));
    await requestCode(app);
    const code = await lastCode(app.mail);
    const fresh = newCredential();

    const res = await confirm(app, code, fresh);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: { id: expect.any(Number) as number, firstName: 'Ayşe', lastName: 'Yılmaz', email: EMAIL, role: 'user', title: null, mustChangePassword: false },
    });
    // signed in with the new cookie; the older session is invalid
    await app.agent.get('/api/auth/me').set('Cookie', sessionCookie(res)).expect(200);
    await app.agent.get('/api/auth/me').set('Cookie', oldCookie).expect(401);
    const [row] = await db.select().from(user).where(eq(user.email, EMAIL));
    expect(row!.sessionVersion).toBe(1);
    expect(row!.mustChangePassword).toBe(false);
    // the new password signs in, the old one does not
    await app.agent.post('/api/auth/signin').send({ email: EMAIL, password: fresh }).expect(200);
    await app.agent.post('/api/auth/signin').send({ email: EMAIL, password: signupBody.password }).expect(401);
    // K-25
    const logs = await db.select().from(loginLog).where(eq(loginLog.event, 'password_reset'));
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ userId: row!.id, subject: 'user', result: 'success' });
  });

  it('accepts a code only once', async () => {
    const app = buildResetApp();
    await signUp(app);
    await requestCode(app);
    const code = await lastCode(app.mail);

    await confirm(app, code).expect(200);
    const again = await confirm(app, code);

    expect(again.status).toBe(400);
    expect(codeOf(again)).toBe('ERR_RESET_CODE_INVALID');
  });

  it('refuses a code after 15 minutes and accepts it just before', async () => {
    const app = buildResetApp();
    await signUp(app);
    await requestCode(app);
    const code = await lastCode(app.mail);

    app.clock.advance(15 * 60 * 1000);
    const late = await confirm(app, code);
    expect(codeOf(late)).toBe('ERR_RESET_CODE_INVALID');

    await requestCode(app);
    await vi.waitFor(() => expect(app.mail.sent).toHaveLength(2));
    const second = await lastCode(app.mail);
    app.clock.advance(15 * 60 * 1000 - 1);
    await confirm(app, second).expect(200);
  });

  it('allows wrong attempts until the 5th, which spends the code even for the right value', async () => {
    const app = buildResetApp();
    await signUp(app);
    await requestCode(app);
    const code = await lastCode(app.mail);
    const wrong = otherThan(code);

    for (let i = 0; i < 4; i += 1) {
      const res = await confirm(app, wrong);
      expect(res.status).toBe(400);
      expect(codeOf(res)).toBe('ERR_RESET_CODE_WRONG');
    }
    const fifth = await confirm(app, wrong);
    expect(codeOf(fifth)).toBe('ERR_RESET_CODE_INVALID');
    expect(codeOf(await confirm(app, code))).toBe('ERR_RESET_CODE_INVALID');
  });

  it('counts a form error not as an attempt', async () => {
    const app = buildResetApp();
    await signUp(app);
    await requestCode(app);
    const code = await lastCode(app.mail);

    for (let i = 0; i < 6; i += 1) {
      const res = await app.agent.post('/api/password-reset/confirm').send({ email: EMAIL, code, password: 'short' });
      expect(bodyOf(res).fields).toEqual({ password: 'too_small' });
    }
    await confirm(app, code).expect(200);
  });

  it('answers unknown, deactivated and real emails with the same sequence', async () => {
    const app = buildResetApp();
    await signUp(app);
    await db.insert(user).values({
      firstName: 'Kapalı', lastName: 'Hesap', birthDate: '1990-01-01', email: 'closed@example.com',
      passwordHash: 'x', status: 'deactivated', createdAt: app.clock.now(), updatedAt: app.clock.now(),
    });
    const emails = [EMAIL, 'nobody@example.com', 'closed@example.com'];
    for (const email of emails) await requestCode(app, email);

    const sequences: string[][] = [];
    for (const email of emails) {
      const seen: string[] = [];
      for (let i = 0; i < 6; i += 1) seen.push(codeOf(await confirm(app, '123456', undefined, email)));
      sequences.push(seen);
    }
    // (in the one-in-a-million case the guess is the real code, the first sequence would differ)
    expect(sequences[1]).toEqual(sequences[0]);
    expect(sequences[2]).toEqual(sequences[0]);
    expect(sequences[0]).toEqual([
      'ERR_RESET_CODE_WRONG', 'ERR_RESET_CODE_WRONG', 'ERR_RESET_CODE_WRONG', 'ERR_RESET_CODE_WRONG',
      'ERR_RESET_CODE_INVALID', 'ERR_RESET_CODE_INVALID',
    ]);
  });

  it('answers ERR_RESET_CODE_INVALID when no code was ever requested, for any email', async () => {
    const app = buildResetApp();
    await signUp(app);

    const real = await confirm(app, '123456');
    const unknown = await confirm(app, '123456', undefined, 'nobody@example.com');

    expect(real.status).toBe(400);
    expect(real.body).toEqual({ code: 'ERR_RESET_CODE_INVALID' });
    expect(unknown.body).toEqual(real.body);
  });

  it('a record of an unknown email never signs anyone in, and a failed reset is logged without the address', async () => {
    const app = buildResetApp();
    await requestCode(app, 'nobody@example.com');
    await confirm(app, '123456', undefined, 'nobody@example.com').expect(400);

    const logs = await db.select().from(loginLog);
    expect(logs.map((l) => l.event)).toEqual(['password_reset_requested', 'password_reset']);
    expect(logs[0]).toMatchObject({ userId: null, subject: 'unknown_email', result: 'success' });
    expect(logs[1]).toMatchObject({ userId: null, subject: 'unknown_email', result: 'failure', failureReason: 'wrong_code' });
    expect(JSON.stringify(logs)).not.toContain('nobody');
  });

  it('writes no email address or code into logs or the error log (K-26)', async () => {
    const app = buildResetApp();
    await signUp(app);
    await requestCode(app);
    const code = await lastCode(app.mail);
    await confirm(app, otherThan(code));
    await confirm(app, code);

    const all = JSON.stringify([app.logLines, app.errorLogEntries]);
    expect(all).not.toContain(EMAIL);
    expect(all).not.toContain(code);
  });

  it('validates code and password shape', async () => {
    const app = buildResetApp();
    const res = await app.agent.post('/api/password-reset/confirm').send({ email: EMAIL, code: 123456, password: newCredential() });

    expect(bodyOf(res)).toEqual({ code: 'ERR_INVALID_INPUT', fields: { code: 'invalid' } });
  });
});

describe('rate limit (K-27)', () => {
  it('answers 429 from the 11th request and the 21st confirm of one IP', async () => {
    const app = buildResetApp();
    for (let i = 0; i < 10; i += 1) await app.agent.post('/api/password-reset/request').send({ email: EMAIL }).expect(200);
    const limited = await app.agent.post('/api/password-reset/request').send({ email: EMAIL });
    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({ code: 'ERR_RATE_LIMITED' });

    for (let i = 0; i < 20; i += 1) await confirm(app, '123456').expect(400);
    expect((await confirm(app, '123456')).status).toBe(429);
  });
});
