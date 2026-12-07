import { eq } from 'drizzle-orm';
import { Router, type Request } from 'express';
import { db } from '../db/client.js';
import { loginLog, type LoginEvent } from '../db/schema/login-log.js';
import { user } from '../db/schema/user.js';
import { AppError } from '../errors/app-error.js';
import { validate } from '../middleware/validate.js';
import { createRateLimiter } from '../middleware/rate-limit.js';
import { ageOn, istanbulToday } from './age.js';
import { hashSecret, spendCompareTime, verifySecret } from './credentials.js';
import { loadSessionUser, requireAuth, toPublicUser } from './middleware.js';
import { signinBody, signupBody, type SigninBody, type SignupBody } from './schemas.js';
import { clearSessionCookie, readSession, setSessionCookie, SESSION_COOKIE } from './session.js';

export interface AuthRouterDeps {
  /** The current time; a parameter so the age boundary and the consent time can be tested. */
  now: () => Date;
}

// KAPSAM § 4.3 K-27: sign-in allows 10 attempts per IP address in 15 minutes
const SIGNIN_LIMIT = 10;
const SIGNIN_WINDOW_MS = 15 * 60 * 1000;

const MIN_AGE = 18;
const MAX_AGE = 100;

/** Walks the `cause` chain: drizzle wraps the mysql2 error, whose `code` names the duplicate key. */
function isDuplicateKey(err: unknown): boolean {
  for (let current = err, depth = 0; current && depth < 5; depth += 1) {
    if ((current as { code?: unknown }).code === 'ER_DUP_ENTRY') return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/** KAPSAM § 4.3 K-25: one row per event. Holds the user id, the event, the result and the IP only. */
async function writeLoginLog(
  req: Request,
  now: Date,
  entry: { userId: number | null; event: LoginEvent; result: 'success' | 'failure' },
): Promise<void> {
  await db.insert(loginLog).values({ ...entry, ip: (req.ip ?? 'unknown').slice(0, 45), createdAt: now });
}

export function createAuthRouter({ now }: AuthRouterDeps): Router {
  const router = Router();

  router.post('/signup', validate({ body: signupBody }), async (req, res) => {
    // Only the validated fields exist on the body; role, status and the rest were dropped (K-2)
    const body = req.body as SignupBody;
    const current = now();

    const age = ageOn(body.birthDate, istanbulToday(current));
    if (age < 0 || age > MAX_AGE) {
      // DECISION: an age over 100 or a future date — chose ERR_INVALID_INPUT on birthDate over ERR_AGE_RESTRICTED
      // because KAPSAM § 6 limits the age to 18–100 but only names ERR_AGE_RESTRICTED for under 18; KAPSAM silent
      throw new AppError('ERR_INVALID_INPUT', { fields: { birthDate: age < 0 ? 'invalid' : 'too_big' } });
    }
    if (age < MIN_AGE) throw new AppError('ERR_AGE_RESTRICTED');

    const passwordHash = await hashSecret(body.password);
    let userId: number;
    try {
      const [result] = await db.insert(user).values({
        firstName: body.firstName,
        lastName: body.lastName,
        birthDate: body.birthDate,
        email: body.email,
        passwordHash,
        kvkkConsentAt: current,
        createdAt: current,
        updatedAt: current,
      });
      userId = result.insertId;
    } catch (err) {
      if (isDuplicateKey(err)) throw new AppError('ERR_EMAIL_EXISTS');
      throw err;
    }

    setSessionCookie(res, { userId, sessionVersion: 0 });
    await writeLoginLog(req, current, { userId, event: 'sign_in', result: 'success' });
    res.status(201).json({
      user: toPublicUser({ id: userId, firstName: body.firstName, lastName: body.lastName, email: body.email, role: 'user' }),
    });
  });

  router.post(
    '/signin',
    createRateLimiter({ windowMs: SIGNIN_WINDOW_MS, limit: SIGNIN_LIMIT }),
    validate({ body: signinBody }),
    async (req, res) => {
      const body = req.body as SigninBody;
      const current = now();
      const [row] = await db.select().from(user).where(eq(user.email, body.email)).limit(1);

      // An unknown email still runs one bcrypt compare, so both failures take about the same time
      const matches = row ? await verifySecret(body.password, row.passwordHash) : (await spendCompareTime(body.password), false);
      if (!row || !matches) {
        await writeLoginLog(req, current, { userId: row?.id ?? null, event: 'sign_in', result: 'failure' });
        throw new AppError('ERR_INVALID_CREDENTIALS');
      }
      // Only someone who knows the value learns that the account is deactivated
      if (row.status !== 'active') {
        await writeLoginLog(req, current, { userId: row.id, event: 'sign_in', result: 'failure' });
        throw new AppError('ERR_ACCOUNT_DEACTIVATED');
      }

      setSessionCookie(res, { userId: row.id, sessionVersion: row.sessionVersion });
      await writeLoginLog(req, current, { userId: row.id, event: 'sign_in', result: 'success' });
      res.json({ user: toPublicUser(row) });
    },
  );

  router.post('/signout', async (req, res) => {
    const cookie = (req.cookies as Record<string, unknown> | undefined)?.[SESSION_COOKIE];
    const found = await loadSessionUser(cookie);
    if (found) {
      // DECISION: does sign-out also end the token on other devices? — chose yes (session version +1) over only
      // clearing this browser's cookie because a copied token must stop working at sign-out; the cost is that
      // every other device signs out too; KAPSAM § 4.3 K-2 says only "sign-out ends it"
      const claims = readSession(cookie);
      if (claims) {
        await db
          .update(user)
          .set({ sessionVersion: claims.sessionVersion + 1, updatedAt: now() })
          .where(eq(user.id, found.id));
      }
      await writeLoginLog(req, now(), { userId: found.id, event: 'sign_out', result: 'success' });
    }
    clearSessionCookie(res);
    res.status(204).end();
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.authUser });
  });

  return router;
}
