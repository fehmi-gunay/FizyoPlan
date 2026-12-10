import type { Express } from 'express';
import { createAuthRouter } from '../../src/auth/router.js';
import { loginLog } from '../../src/db/schema/login-log.js';
import { passwordResetCode } from '../../src/db/schema/password-reset.js';
import { user } from '../../src/db/schema/user.js';
import { FakeMailSender } from '../../src/mail/index.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { createPasswordResetRouter } from '../../src/password-reset/router.js';
import { makeTestCredential, validSignup } from '../helpers/auth-app.js';
import { buildTestApp } from '../helpers/test-app.js';
import { clearTables } from '../helpers/test-db.js';

export { bodyOf, db, sessionCookie, validSignup } from '../helpers/auth-app.js';

export const START = new Date('2027-03-15T10:00:00Z');

/** A movable clock so the 15-minute and 60-second rules can be tested. */
export function makeClock(start: Date = START) {
  let current = start.getTime();
  return {
    now: () => new Date(current),
    advance(ms: number) {
      current += ms;
    },
  };
}

export function buildResetApp(clock = makeClock(), mail = new FakeMailSender()) {
  const built = buildTestApp({
    routes: (app: Express) => {
      mountRouter(app, '/api/auth', createAuthRouter({ now: clock.now, mail }));
      mountRouter(app, '/api/password-reset', createPasswordResetRouter({ now: clock.now, mail }));
    },
  });
  return { ...built, clock, mail };
}

export async function resetTables(): Promise<void> {
  await clearTables(passwordResetCode, loginLog, user);
}

/** The code in the last mail sent (the only 6-digit number in the text). */
export async function lastCode(mail: FakeMailSender): Promise<string> {
  const { vi } = await import('vitest');
  await vi.waitFor(() => {
    if (mail.sent.length === 0) throw new Error('no mail yet');
  });
  const text = mail.sent[mail.sent.length - 1]!.text;
  return /\b(\d{6})\b/.exec(text)![1]!;
}

export const newCredential = makeTestCredential;
export const signupBody = validSignup;

export function otherThan(code: string): string {
  return code === '000000' ? '000001' : '000000';
}

/** The `code` of an error answer (supertest types a body as `any`). */
export function codeOf(res: { body: unknown }): string {
  return (res.body as { code: string }).code;
}
