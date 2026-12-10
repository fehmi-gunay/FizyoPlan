import { and, eq, gt, isNull, lt, sql } from 'drizzle-orm';
import { Router } from 'express';
import { defaultMailSender, logMailFailure } from '../auth/welcome-mail.js';
import { hashSecret } from '../auth/credentials.js';
import { writeLoginLog } from '../auth/login-log.js';
import { toPublicUser } from '../auth/middleware.js';
import { setSessionCookie } from '../auth/session.js';
import { db } from '../db/client.js';
import { passwordResetCode } from '../db/schema/password-reset.js';
import { user } from '../db/schema/user.js';
import { AppError } from '../errors/app-error.js';
import type { MailSender } from '../mail/index.js';
import { resetCodeMail } from '../mail/texts/password-reset.js';
import { createRateLimiter } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';
import { confirmResetBody, requestResetBody, type ConfirmResetBody, type RequestResetBody } from './contract.js';
import {
  CODE_LIFETIME_MS,
  emailKeyOf,
  generateCode,
  hashCode,
  hashesEqual,
  MAX_ATTEMPTS,
  RESEND_AFTER_SECONDS,
} from './reset-code.js';

export interface PasswordResetRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
  /** Sends the code; the real server uses SMTP, tests inject the fake. */
  mail?: MailSender;
}

// DECISION: reset rate limit numbers — chose 10 requests and 20 confirms per IP in 15 minutes over a tighter limit
// because KAPSAM K-27 names no figure for reset and a group on one shared network (SUS test) must not be stopped; KAPSAM silent
const REQUEST_LIMIT = 10;
const CONFIRM_LIMIT = 20;
const WINDOW_MS = 15 * 60 * 1000;

// Spent and unreachable rows are removed after a day, so rows of arbitrary addresses do not pile up
const PURGE_AFTER_MS = 24 * 60 * 60 * 1000;

// What a hash is compared with when no row exists, so a missing row costs the same comparison
const NO_ROW_HASH = '0'.repeat(64);

// A code lives 15 minutes and a new one can be asked for every 60 seconds, so 16 replaced codes cover its lifetime
const MAX_REPLACED = 16;

function splitHashes(joined: string | null): string[] {
  return joined ? joined.split(' ').filter((hash) => hash.length > 0) : [];
}

export function createPasswordResetRouter({ now, mail }: PasswordResetRouterDeps): Router {
  const router = Router();
  const sender = (): MailSender => mail ?? defaultMailSender();

  // KAPSAM § 4.3 K-23, K-27: always the same answer; an unknown or closed account gets a dummy record, but no mail
  router.post(
    '/request',
    createRateLimiter({ windowMs: WINDOW_MS, limit: REQUEST_LIMIT }),
    validate({ body: requestResetBody }),
    async (req, res) => {
      const { email } = req.body as RequestResetBody;
      const current = now();
      const emailKey = emailKeyOf(email);

      await db.delete(passwordResetCode).where(lt(passwordResetCode.expiresAt, new Date(current.getTime() - PURGE_AFTER_MS)));

      const [account] = await db.select({ id: user.id, status: user.status }).from(user).where(eq(user.email, email)).limit(1);
      const [existing] = await db
        .select({ createdAt: passwordResetCode.createdAt, codeHash: passwordResetCode.codeHash, previousCodeHashes: passwordResetCode.previousCodeHashes })
        .from(passwordResetCode)
        .where(eq(passwordResetCode.emailKey, emailKey))
        .limit(1);

      // DECISION: a request under 60 s after the last code — chose the same 200 with no new code over ERR_RATE_LIMITED
      // because the answer must not reveal the account (docs/api/password-reset.md)
      const tooSoon = existing !== undefined && current.getTime() - existing.createdAt.getTime() < RESEND_AFTER_SECONDS * 1000;
      if (!tooSoon) {
        // The newest hashes first; a new code never equals the current or a replaced one, or it would be answered as invalid
        const replaced = existing ? [existing.codeHash, ...splitHashes(existing.previousCodeHashes)].slice(0, MAX_REPLACED) : [];
        let code = generateCode();
        while (replaced.includes(hashCode(emailKey, code))) code = generateCode();
        const values = {
          codeHash: hashCode(emailKey, code),
          previousCodeHashes: replaced.length > 0 ? replaced.join(' ') : null,
          attempts: 0,
          expiresAt: new Date(current.getTime() + CODE_LIFETIME_MS),
          usedAt: null,
          createdAt: current,
        };
        // A new code overwrites the row, so the older code is invalid at once (K-23)
        await db
          .insert(passwordResetCode)
          .values({ emailKey, ...values })
          .onDuplicateKeyUpdate({ set: values });

        if (account?.status === 'active') {
          // Not awaited: the answer time must not tell a real account from an unknown one. A failure is logged
          // without the address and never changes the answer.
          const { subject, text } = resetCodeMail(code);
          sender()
            .send({ to: email, subject, text })
            .catch(() => logMailFailure('reset_code_mail'));
        }
      }

      // K-25: the request is logged, for an unknown address too (by `subject`; the address is never stored)
      await writeLoginLog(db, req, current, {
        userId: account?.id ?? null,
        subject: account ? 'user' : 'unknown_email',
        event: 'password_reset_requested',
        result: 'success',
      });

      res.json({ resendAfterSeconds: RESEND_AFTER_SECONDS });
    },
  );

  router.post(
    '/confirm',
    createRateLimiter({ windowMs: WINDOW_MS, limit: CONFIRM_LIMIT }),
    validate({ body: confirmResetBody }),
    async (req, res) => {
      const { email, code, password } = req.body as ConfirmResetBody;
      const current = now();
      const emailKey = emailKeyOf(email);

      const [account] = await db.select().from(user).where(eq(user.email, email)).limit(1);
      const [row] = await db.select().from(passwordResetCode).where(eq(passwordResetCode.emailKey, emailKey)).limit(1);

      // K-25: a failed reset is logged too; an unknown address is told by `subject`, the address is never stored
      const fail = async (errorCode: 'ERR_RESET_CODE_WRONG' | 'ERR_RESET_CODE_INVALID'): Promise<never> => {
        await writeLoginLog(db, req, current, {
          userId: account?.id ?? null,
          subject: account ? 'user' : 'unknown_email',
          event: 'password_reset',
          result: 'failure',
          failureReason: errorCode === 'ERR_RESET_CODE_WRONG' ? 'wrong_code' : 'code_expired',
        });
        throw new AppError(errorCode);
      };

      // The same hashing and comparison run whether a row exists or not
      const matches = hashesEqual(hashCode(emailKey, code), row?.codeHash ?? NO_ROW_HASH);
      // Every stored hash is compared (no early exit), so the work does not depend on the record
      const givenHash = hashCode(emailKey, code);
      const replacedHashes = splitHashes(row?.previousCodeHashes ?? null);
      const isOlderCode = replacedHashes.map((hash) => hashesEqual(givenHash, hash)).includes(true);
      const usable =
        row !== undefined && row.usedAt === null && row.expiresAt.getTime() > current.getTime() && row.attempts < MAX_ATTEMPTS;
      if (!row || !usable || isOlderCode) return fail('ERR_RESET_CODE_INVALID');

      if (!matches) {
        // Counted only while this very code is still the live one
        const [counted] = await db
          .update(passwordResetCode)
          // LAST_INSERT_ID(expr) hands the new count back in the answer of this very statement
          .set({ attempts: sql`LAST_INSERT_ID(${passwordResetCode.attempts} + 1)` })
          .where(
            and(
              eq(passwordResetCode.id, row.id),
              eq(passwordResetCode.codeHash, row.codeHash),
              isNull(passwordResetCode.usedAt),
              lt(passwordResetCode.attempts, MAX_ATTEMPTS),
            ),
          );
        if (counted.affectedRows === 0) return fail('ERR_RESET_CODE_INVALID');
        // The 5th wrong attempt spends the code
        return fail(counted.insertId < MAX_ATTEMPTS ? 'ERR_RESET_CODE_WRONG' : 'ERR_RESET_CODE_INVALID');
      }

      // A dummy record (unknown or closed account) can never succeed
      if (!account || account.status !== 'active') return fail('ERR_RESET_CODE_INVALID');

      const passwordHash = await hashSecret(password);
      const sessionVersion = await db.transaction(async (tx) => {
        // Single use: only one request can flip `usedAt`
        const [spent] = await tx
          .update(passwordResetCode)
          .set({ usedAt: current })
          .where(
            and(
              eq(passwordResetCode.id, row.id),
              eq(passwordResetCode.codeHash, row.codeHash),
              isNull(passwordResetCode.usedAt),
              lt(passwordResetCode.attempts, MAX_ATTEMPTS),
              gt(passwordResetCode.expiresAt, current),
            ),
          );
        // Lost the race: another request spent the code first. Nothing was written, so the transaction just ends.
        if (spent.affectedRows === 0) return null;

        // Older sessions end (K-23); a reset also clears the must-change-password flag (K-24)
        await tx
          .update(user)
          .set({
            passwordHash,
            sessionVersion: sql`${user.sessionVersion} + 1`,
            mustChangePassword: false,
            updatedAt: current,
          })
          .where(eq(user.id, account.id));
        await writeLoginLog(tx, req, current, { userId: account.id, subject: 'user', event: 'password_reset', result: 'success' });
        const [fresh] = await tx.select({ sessionVersion: user.sessionVersion }).from(user).where(eq(user.id, account.id)).limit(1);
        return fresh!.sessionVersion;
      });

      // Logged after the transaction, so the row is kept
      if (sessionVersion === null) return fail('ERR_RESET_CODE_INVALID');

      setSessionCookie(res, { userId: account.id, sessionVersion });
      // The flag was cleared in the transaction above; `account` was read before it
      res.json({ user: toPublicUser({ ...account, mustChangePassword: false }) });
    },
  );

  return router;
}
