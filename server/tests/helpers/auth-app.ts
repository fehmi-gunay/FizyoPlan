import { randomBytes } from 'node:crypto';
import type { Express } from 'express';
import { requireAuth, requireRole } from '../../src/auth/middleware.js';
import { createAuthRouter } from '../../src/auth/router.js';
import { loginLog } from '../../src/db/schema/login-log.js';
import { user } from '../../src/db/schema/user.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { buildTestApp } from './test-app.js';
import { clearTables, db } from './test-db.js';

export const FIXED_NOW = new Date('2027-03-15T10:00:00Z');

/** A fresh value per test run that follows the rule (8+ characters, a letter, a digit); never a fixed literal. */
export function makeTestCredential(): string {
  return `a1${randomBytes(8).toString('hex')}`;
}

export const testCredential = makeTestCredential();

export const validSignup = {
  firstName: 'Ayşe',
  lastName: 'Yılmaz',
  birthDate: '1990-05-20',
  email: 'ayse@example.com',
  password: testCredential,
  kvkkConsent: true,
};

/** The real auth router on the test database, plus probe routes that sit behind requireAuth / requireRole. */
export function buildAuthApp(now: () => Date = () => FIXED_NOW) {
  return buildTestApp({
    routes: (app: Express) => {
      mountRouter(app, '/api/auth', createAuthRouter({ now }));
      app.get('/api/probe/any', requireAuth, (_req, res) => res.json({ ok: true }));
      app.get('/api/probe/expert', requireAuth, requireRole('expert', 'admin'), (_req, res) => res.json({ ok: true }));
      app.get('/api/probe/admin', requireAuth, requireRole('admin'), (_req, res) => res.json({ ok: true }));
    },
  });
}

export async function resetAuthTables(): Promise<void> {
  await clearTables(loginLog, user);
}

export { db };

/** The `name=value` part of the session cookie in a response, ready for `.set('Cookie', …)`. */
export function sessionCookie(res: { headers: Record<string, unknown> }): string {
  const list = res.headers['set-cookie'] as string[] | undefined;
  const found = list?.find((c) => c.startsWith('fp_session=') && !c.startsWith('fp_session=;'));
  if (!found) throw new Error('no session cookie in the response');
  return found.split(';')[0]!;
}

/** The JSON answer with the shapes the auth tests read (supertest types a body as `any`). */
export function bodyOf(res: { body: unknown }) {
  return res.body as {
    user: { id: number; firstName: string; lastName: string; email: string; role: string };
    code: string;
    fields: Record<string, string>;
  };
}
