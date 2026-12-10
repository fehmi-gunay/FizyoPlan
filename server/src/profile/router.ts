import { Router } from 'express';
import { isTooLongForBcrypt, verifySecret } from '../auth/credentials.js';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { clearSessionCookie } from '../auth/session.js';
import { db } from '../db/client.js';
import { user } from '../db/schema/user.js';
import { AppError } from '../errors/app-error.js';
import { createRateLimiter } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';
import { eq } from 'drizzle-orm';
import {
  deleteAccountBody,
  getMyDataQuery,
  getProfileQuery,
  updateProfileBody,
  type DeleteAccountBody,
  type UpdateProfileBody,
} from './contract.js';
import { deleteAccount, getMyData, getProfile, updateName } from './service.js';

export interface ProfileRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

// K-27: same numbers as sign-in (10 wrong passwords per IP in 15 minutes; successful requests are not counted), with
// its own counter
// DECISION: deletion has its own counter per signed-in user with the sign-in numbers — chose that over sharing the sign-in IP counter because the limiter lives inside the auth router; KAPSAM silent
const DELETE_LIMIT = 10;
const WINDOW_MS = 15 * 60 * 1000;

/**
 * Routes of the "profile" area, mounted at /api/profile. Users only: experts and admins get ERR_FORBIDDEN (K-22).
 * Bodies and answers carry health data: never logged (K-26).
 */
export function createProfileRouter({ now }: ProfileRouterDeps): Router {
  const router = Router();
  const guard = [requireAuth, requireRole('user')];

  router.get('/', ...guard, validate({ query: getProfileQuery }), async (req, res) => {
    res.json(await getProfile(req.authUser!.id, now()));
  });

  router.patch('/', ...guard, validate({ body: updateProfileBody }), async (req, res) => {
    const body = req.body as UpdateProfileBody;
    res.json(await updateName(req.authUser!.id, body.firstName, body.lastName, now()));
  });

  router.get('/data', ...guard, validate({ query: getMyDataQuery }), async (req, res) => {
    res.json(await getMyData(req.authUser!.id));
  });

  router.post(
    '/delete',
    ...guard,
    createRateLimiter({
      windowMs: WINDOW_MS,
      limit: DELETE_LIMIT,
      skipSuccessfulRequests: true,
      // Counted per signed-in user (the guard above already set authUser)
      keyGenerator: (req) => `user:${req.authUser!.id}`,
    }),
    validate({ body: deleteAccountBody }),
    async (req, res) => {
      const { password } = req.body as DeleteAccountBody;
      const userId = req.authUser!.id;
      const [row] = await db.select({ passwordHash: user.passwordHash }).from(user).where(eq(user.id, userId)).limit(1);
      if (!row) throw new AppError('ERR_UNAUTHENTICATED');
      // A value bcrypt would cut is refused like a wrong one
      const matches = !isTooLongForBcrypt(password) && (await verifySecret(password, row.passwordHash));
      if (!matches) throw new AppError('ERR_INVALID_CREDENTIALS');

      await deleteAccount(userId);
      clearSessionCookie(res);
      res.status(204).end();
    },
  );

  return router;
}
