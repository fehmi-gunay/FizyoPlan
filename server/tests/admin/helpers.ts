import type { Express } from 'express';
import { createAdminRouter } from '../../src/admin/router.js';
import { hashSecret } from '../../src/auth/credentials.js';
import { requireAuth } from '../../src/auth/middleware.js';
import { createAuthRouter } from '../../src/auth/router.js';
import { SESSION_COOKIE, signSession } from '../../src/auth/session.js';
import { exercise, exerciseVersion } from '../../src/db/schema/exercise.js';
import { loginLog } from '../../src/db/schema/login-log.js';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { healthSurvey } from '../../src/db/schema/survey.js';
import { user, type UserRole } from '../../src/db/schema/user.js';
import { FakeMailSender } from '../../src/mail/index.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { FIXED_NOW, makeTestCredential } from '../helpers/auth-app.js';
import { buildTestApp } from '../helpers/test-app.js';
import { clearTables, db } from '../helpers/test-db.js';

export { FIXED_NOW, db };

/** The auth and admin routers on the test database with a fake mailbox, plus a probe behind the gate. */
/** A temporary-value generator for tests: fake-marked, different on every call, so a resend is visible. */
export function fakeTemporaries(): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `fake-Temp-${n}23`;
  };
}

export function buildAdminApp(options: { now?: () => Date; mail?: FakeMailSender } = {}) {
  const now = options.now ?? (() => FIXED_NOW);
  const mail = options.mail ?? new FakeMailSender();
  const built = buildTestApp({
    routes: (app: Express) => {
      mountRouter(app, '/api/auth', createAuthRouter({ now, mail }));
      mountRouter(app, '/api/admin', createAdminRouter({ now, mail, generateTemporary: fakeTemporaries() }));
      app.get('/api/probe/any', requireAuth, (_req, res) => res.json({ ok: true }));
    },
  });
  return { ...built, mail };
}

export async function resetAdminTables(): Promise<void> {
  await clearTables(loginLog, planExercise, exercisePlan, healthSurvey, exerciseVersion, exercise, user);
}

let counter = 0;

export interface MadeAccount {
  id: number;
  email: string;
  credential: string;
  cookie: string;
}

/** An account straight in the database (no sign-in); the cookie is valid for its current session version. */
export async function makeAccount(
  role: UserRole,
  extra: Partial<{ mustChangePassword: boolean; status: 'active' | 'deactivated'; title: string; firstName: string; lastName: string }> = {},
): Promise<MadeAccount> {
  counter += 1;
  const credential = makeTestCredential();
  const email = `${role}${counter}@example.com`;
  const [created] = await db
    .insert(user)
    .values({
      firstName: extra.firstName ?? `Ad${counter}`,
      lastName: extra.lastName ?? `Soyad${counter}`,
      title: extra.title ?? null,
      birthDate: '1990-05-20',
      email,
      passwordHash: await hashSecret(credential),
      role,
      status: extra.status ?? 'active',
      mustChangePassword: extra.mustChangePassword ?? false,
      createdAt: FIXED_NOW,
      updatedAt: FIXED_NOW,
    })
    .$returningId();
  const id = created!.id;
  return { id, email, credential, cookie: `${SESSION_COOKIE}=${signSession({ userId: id, sessionVersion: 0 })}` };
}
