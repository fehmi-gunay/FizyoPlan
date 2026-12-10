import { and, eq, sql } from 'drizzle-orm';
import { Router, type RequestHandler } from 'express';
import { db } from '../db/client.js';
import { user } from '../db/schema/user.js';
import { AppError } from '../errors/app-error.js';
import { validate } from '../middleware/validate.js';
import { createRateLimiter } from '../middleware/rate-limit.js';
import { ageOn, istanbulToday } from './age.js';
import { hashSecret, spendCompareTime, verifySecret } from './credentials.js';
import { purgeOldLoginLogs, writeLoginLog } from './login-log.js';
import { loadSessionUser, requireSession, toPublicUser } from './middleware.js';
import { setPasswordBody, type SetPasswordBody } from '../admin/contract.js';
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

/**
 * K-25, K-27: a sign-in turned away by the rate limit is logged too. The limit runs before the body is read, so the
 * account is not known: the row says `unknown_email`.
 */
// DECISION: a rate-limited sign-in row — chose subject unknown_email with no user over reading the body first because the limit must answer before any work is done; KAPSAM silent
function logRateLimited(limiter: RequestHandler, now: () => Date): RequestHandler {
  return (req, res, next) => {
    limiter(req, res, (err?: unknown) => {
      if (err instanceof AppError && err.code === 'ERR_RATE_LIMITED') {
        writeLoginLog(db, req, now(), {
          userId: null,
          subject: 'unknown_email',
          event: 'sign_in',
          result: 'failure',
          failureReason: 'rate_limited',
        }).then(
          () => next(err),
          () => next(err),
        );
        return;
      }
      next(err);
    });
  };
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
        user: toPublicUser({ id: userId, firstName: body.firstName, lastName: body.lastName, email: body.email, role: 'user', title: null, mustChangePassword: false }),
      });
    },
  );

  router.post(
    '/signin',
    logRateLimited(createRateLimiter({ windowMs: WINDOW_MS, limit: SIGNIN_LIMIT, skipSuccessfulRequests: true }), now),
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
          failureReason: row ? 'wrong_password' : 'unknown_account',
        });
        throw new AppError('ERR_INVALID_CREDENTIALS');
      }
      // Only someone who knows the value learns that the account is deactivated
      if (row.status !== 'active') {
        await writeLoginLog(db, req, current, {
          userId: row.id,
          subject: 'user',
          event: 'sign_in',
          result: 'failure',
          failureReason: 'account_closed',
        });
        throw new AppError('ERR_ACCOUNT_DEACTIVATED');
      }

      await writeLoginLog(db, req, current, { userId: row.id, subject: 'user', event: 'sign_in', result: 'success' });
      // K-25: rows older than 1 year go
      await purgeOldLoginLogs(current);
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

  router.get('/me', requireSession, (req, res) => {
    res.json({ user: req.authUser });
  });

  // KAPSAM § 4.3 K-24, AU-5: an expert (or the seeded admin) replaces the temporary password. The session proves the
  // old one, so it is not asked; the new one must differ from it. Not behind the gate (requireSession).
  router.post('/password', requireSession, validate({ body: setPasswordBody }), async (req, res) => {
    const { newPassword } = req.body as SetPasswordBody;
    const current = now();
    const account = req.authUser!;
    if (!account.mustChangePassword) throw new AppError('ERR_INVALID_STATE');

    const [row] = await db.select({ passwordHash: user.passwordHash }).from(user).where(eq(user.id, account.id)).limit(1);
    if (!row) throw new AppError('ERR_UNAUTHENTICATED');
    if (await verifySecret(newPassword, row.passwordHash)) throw new AppError('ERR_PASSWORD_SAME_AS_TEMPORARY');

    const passwordHash = await hashSecret(newPassword);
    const sessionVersion = await db.transaction(async (tx) => {
      // Only one request can flip the flag; older sessions end (session version + 1)
      const [changed] = await tx
        .update(user)
        .set({
          passwordHash,
          mustChangePassword: false,
          sessionVersion: sql`${user.sessionVersion} + 1`,
          updatedAt: current,
        })
        .where(and(eq(user.id, account.id), eq(user.mustChangePassword, true)));
      if (changed.affectedRows === 0) throw new AppError('ERR_INVALID_STATE');
      await writeLoginLog(tx, req, current, { userId: account.id, subject: 'user', event: 'password_set', result: 'success' });
      const [fresh] = await tx.select({ sessionVersion: user.sessionVersion }).from(user).where(eq(user.id, account.id)).limit(1);
      return fresh!.sessionVersion;
    });

    setSessionCookie(res, { userId: account.id, sessionVersion });
    res.json({ mustChangePassword: false });
  });

  return router;
}
