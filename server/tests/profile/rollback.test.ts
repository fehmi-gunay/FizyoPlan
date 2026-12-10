import { eq, sql } from 'drizzle-orm';
import type { Express } from 'express';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { hashSecret } from '../../src/auth/credentials.js';
import { SESSION_COOKIE, signSession } from '../../src/auth/session.js';
import { loginLog } from '../../src/db/schema/login-log.js';
import { passwordResetCode } from '../../src/db/schema/password-reset.js';
import { user } from '../../src/db/schema/user.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { emailKeyOf } from '../../src/password-reset/reset-code.js';
import { createProfileRouter } from '../../src/profile/router.js';
import { makeTestCredential } from '../helpers/auth-app.js';
import { buildTestApp } from '../helpers/test-app.js';
import { closeTestDb, db } from '../helpers/test-db.js';
import { FIXED_NOW, resetPlanTables } from '../plan/helpers.js';

// K-22 (🧪): "all rows at once". A failure in the last step of the deletion rolls back the earlier ones: the user stays,
// the sign-in logs keep their subject, the reset code stays, and nothing is half deleted.

vi.mock('../../src/profile/sus-hook.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/profile/sus-hook.js')>()),
  deleteSusData: () => Promise.reject(new Error('simulated failure')),
}));

beforeEach(async () => {
  await db.delete(passwordResetCode).where(sql`id >= 0`);
  await resetPlanTables();
});
afterAll(async () => {
  await db.delete(passwordResetCode).where(sql`id >= 0`);
  await resetPlanTables();
  await closeTestDb();
});

it('rolls back everything when a step fails: 500, user kept, logs not relabelled, reset code kept', async () => {
  const password = makeTestCredential();
  const [created] = await db
    .insert(user)
    .values({
      firstName: 'A',
      lastName: 'B',
      birthDate: '1990-05-20',
      email: 'rollback@example.com',
      passwordHash: await hashSecret(password),
      createdAt: FIXED_NOW,
      updatedAt: FIXED_NOW,
    })
    .$returningId();
  const id = created!.id;
  await db.insert(loginLog).values({ userId: id, subject: 'user', event: 'sign_in', result: 'success', ip: '127.0.0.1', createdAt: FIXED_NOW });
  await db.insert(passwordResetCode).values({ emailKey: emailKeyOf('rollback@example.com'), codeHash: 'h', expiresAt: FIXED_NOW, createdAt: FIXED_NOW });

  const app = buildTestApp({ routes: (a: Express) => mountRouter(a, '/api/profile', createProfileRouter({ now: () => FIXED_NOW })) });
  const res = await app.agent
    .post('/api/profile/delete')
    .set('Cookie', `${SESSION_COOKIE}=${signSession({ userId: id, sessionVersion: 0 })}`)
    .send({ password });

  expect(res.status).toBe(500);
  expect(await db.select().from(user).where(eq(user.id, id))).toHaveLength(1);
  expect((await db.select().from(loginLog).where(eq(loginLog.userId, id)))[0]!.subject).toBe('user');
  expect(await db.select().from(passwordResetCode)).toHaveLength(1);
});
