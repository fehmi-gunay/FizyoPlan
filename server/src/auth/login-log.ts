import { lt } from 'drizzle-orm';
import type { Request } from 'express';
import { db } from '../db/client.js';
import { createLogger } from '../logging/logger.js';
import {
  LOGIN_LOG_RETENTION_DAYS,
  loginLog,
  type LoginEvent,
  type LoginFailureReason,
  type LoginSubject,
} from '../db/schema/login-log.js';

const logger = createLogger();

/** What an insert can run on: the database itself or a transaction. */
export type LogExecutor = Pick<typeof db, 'insert'>;

export interface LoginLogEntry {
  userId: number | null;
  subject: LoginSubject;
  event: LoginEvent;
  result: 'success' | 'failure';
  /** Set only on a failed row (design § 37). */
  failureReason?: LoginFailureReason;
  /** The admin who did an `expert_*` event. */
  actorId?: number;
}

export function clientIp(req: Request): string {
  return (req.ip ?? 'unknown').slice(0, 45);
}

/**
 * KAPSAM § 4.3 K-25: one row per event. Holds the user id (or `subject` unknown_email), the event, the result, the
 * reason of a failure, the acting admin of an expert-account event and the IP only. The email that was typed is
 * never stored (§ 4.1 `LoginLog`).
 */
export async function writeLoginLog(executor: LogExecutor, req: Request, now: Date, entry: LoginLogEntry): Promise<void> {
  await executor.insert(loginLog).values({
    userId: entry.userId,
    subject: entry.subject,
    event: entry.event,
    result: entry.result,
    failureReason: entry.failureReason ?? null,
    actorId: entry.actorId ?? null,
    ip: clientIp(req),
    createdAt: now,
  });
}

/** KAPSAM § 4.3 K-25: rows are kept 1 year. Called when the log is read and after a successful sign-in. */
export async function purgeOldLoginLogs(now: Date): Promise<void> {
  const cutoff = new Date(now.getTime() - LOGIN_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  try {
    await db.delete(loginLog).where(lt(loginLog.createdAt, cutoff));
  } catch {
    // Cleanup never fails the request that triggered it (a sign-in, a log read); the next call tries again
    logger.log('warn', { operation: 'login_log_purge', code: 'ERR_INTERNAL' });
  }
}
