import { eq, sql } from 'drizzle-orm';
import { Router, type Request } from 'express';
import { db } from '../db/client.js';
import { loginLog, type LoginEvent, type LoginSubject } from '../db/schema/login-log.js';
import { user } from '../db/schema/user.js';
import { AppError } from '../errors/app-error.js';
import { validate } from '../middleware/validate.js';
import { createRateLimiter } from '../middleware/rate-limit.js';
import { ageOn, istanbulToday } from './age.js';
import { hashSecret, spendCompareTime, verifySecret } from './credentials.js';
import { loadSessionUser, requireAuth, toPublicUser } from './middleware.js';
import { signinBody, signupBody, type SigninBody, type SignupBody } from './schemas.js';
import { clearSessionCookie, setSessionCookie, SESSION_COOKIE } from './session.js';
import { defaultMailSender, sendWelcomeMail } from './welcome-mail.js';
import type { MailSender } from '../mail/index.js';

export interface AuthRouterDeps {
  /** The current time; a parameter so the age boundary and the consent time can be tested. */
  now: () => Date;
  /** Sends the welcome email (KAPSAM § 5); the real server uses SMTP, tests inject the fake. */
  mail?: MailSender;
}

// KAPSAM § 4.3 K-27: sign-in allows 10 failed attempts per IP address in 15 minutes (successful ones are not
// counted); sign-up allows 30 attempts
const SIGNIN_LIMIT = 10;
const SIGNUP_LIMIT = 30;
const WINDOW_MS = 15 * 60 * 1000;

// Longer than any value sign-up accepts, so it can never match: sign-in answers it like a wrong value
const SIGNIN_MAX_LENGTH = 200;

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

/** What an insert can run on: the database itself or a transaction. */
type Executor = Pick<typeof db, 'insert'>;

/**
 * KAPSAM § 4.3 K-25: one row per event. Holds the user id (or `subject` unknown_email), the event, the result and
 * the IP only. The email that was typed is never stored (§ 4.1 `LoginLog`).
 */
async function writeLoginLog(
  executor: Executor,
  req: Request,
  now: Date,
  entry: { userId: number | null; subject: LoginSubject; event: LoginEvent; result: 'success' | 'failure' },
): Promise<void> {
  await executor.insert(loginLog).values({ ...entry, ip: (req.ip ?? 'unknown').slice(0, 45), createdAt: now });
}

export function createAuthRouter({ now, mail }: AuthRouterDeps): Router {
  const router = Router();

  // KAPSAM § 4.3 K-27: sign-up has its own counter and limit
  router.post(
    '/signup',
    createRateLimiter({ windowMs: WINDOW_MS, limit: SIGNUP_LIMIT }),
    validate({ body: signupBody }),
    async (req, res) => {
      // Only the validated fields exist on the body; role, status and the rest were dropped (K-2)
      const body = req.body as SignupBody;
      const current = now();

      // KAPSAM § 6: the age is 18–100. Under 18 is ERR_AGE_RESTRICTED (K-1); a future date or an age over 100 is an
      // invalid birth date.
      const age = ageOn(body.birthDate, istanbulToday(current));
      if (age < 0 || age > MAX_AGE) {
        throw new AppError('ERR_INVALID_INPUT', { fields: { birthDate: age < 0 ? 'invalid' : 'too_big' } });
      }
      if (age < MIN_AGE) throw new AppError('ERR_AGE_RESTRICTED');

      const passwordHash = await hashSecret(body.password);
      let userId: number;
      try {
        // The user and the log row are written together; the cookie is set only after both are stored
        userId = await db.transaction(async (tx) => {
          const [result] = await tx.insert(user).values({
            firstName: body.firstName,
            lastName: body.lastName,
            birthDate: body.birthDate,
            email: body.email,
            passwordHash,
            kvkkConsentAt: current,
            createdAt: current,
            updatedAt: current,
          });
          await writeLoginLog(tx, req, current, {
            userId: result.insertId,
            subject: 'user',
            event: 'sign_in',
            result: 'success',
          });
          return result.insertId;
        });
      } catch (err) {
        if (isDuplicateKey(err)) throw new AppError('ERR_EMAIL_EXISTS');
        throw err;
      }

      // KAPSAM § 5: the welcome mail never fails the sign-up
      sendWelcomeMail(mail ?? defaultMailSender(), body.email, body.firstName);
      setSessionCookie(res, { userId, sessionVersion: 0 });
      res.status(201).json({
        user: toPublicUser({ id: userId, firstName: body.firstName, lastName: body.lastName, email: body.email, role: 'user' }),
      });
    },
  );

  router.post(
    '/signin',
    createRateLimiter({ windowMs: WINDOW_MS, limit: SIGNIN_LIMIT, skipSuccessfulRequests: true }),
    validate({ body: signinBody }),
    async (req, res) => {
      const body = req.body as SigninBody;
      const current = now();
      const [row] = await db.select().from(user).where(eq(user.email, body.email)).limit(1);

      // An unknown email (or a value too long to be real) still runs one bcrypt compare, so every failure takes
      // about the same time
      const comparable = row !== undefined && body.password.length <= SIGNIN_MAX_LENGTH;
      const matches = comparable ? await verifySecret(body.password, row.passwordHash) : (await spendCompareTime(body.password), false);
      if (!row || !matches) {
        await writeLoginLog(db, req, current, {
          userId: row?.id ?? null,
          subject: row ? 'user' : 'unknown_email',
          event: 'sign_in',
          result: 'failure',
        });
        throw new AppError('ERR_INVALID_CREDENTIALS');
      }
      // Only someone who knows the value learns that the account is deactivated
      if (row.status !== 'active') {
        await writeLoginLog(db, req, current, { userId: row.id, subject: 'user', event: 'sign_in', result: 'failure' });
        throw new AppError('ERR_ACCOUNT_DEACTIVATED');
      }

      await writeLoginLog(db, req, current, { userId: row.id, subject: 'user', event: 'sign_in', result: 'success' });
      setSessionCookie(res, { userId: row.id, sessionVersion: row.sessionVersion });
      res.json({ user: toPublicUser(row) });
    },
  );

  router.post('/signout', async (req, res) => {
    const found = await loadSessionUser((req.cookies as Record<string, unknown> | undefined)?.[SESSION_COOKIE]);
    if (found) {
      // Sign-out ends the sessions on every device (Fehmi's decision, KAPSAM § 4.3 K-2). One atomic statement, so
      // two sign-outs at once never lose a bump.
      await db
        .update(user)
        .set({ sessionVersion: sql`${user.sessionVersion} + 1`, updatedAt: now() })
        .where(eq(user.id, found.id));
      await writeLoginLog(db, req, now(), { userId: found.id, subject: 'user', event: 'sign_out', result: 'success' });
    }
    clearSessionCookie(res);
    res.status(204).end();
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.authUser });
  });

  return router;
}
