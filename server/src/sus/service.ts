import { and, eq, inArray, isNotNull } from 'drizzle-orm';
import { db } from '../db/client.js';
import { exercisePlan } from '../db/schema/plan.js';
import { susResponse, susSnooze } from '../db/schema/sus.js';
import { addDays, istanbulDate, susScore } from '../domain/clinical/index.js';
import { AppError } from '../errors/app-error.js';
import type { SubmitSusBody, SusStatus } from './contract.js';

/** The pool or an open transaction. */
export type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * K-21: "7 active days" = the plan was approved at least 7 calendar days ago (today >= start date + 7, suspended days
 * count; Fehmi's lead decision, 2026-12-10).
 */
const OFFER_AFTER_DAYS = 7;

function isDuplicateEntry(error: unknown): boolean {
  for (let current = error, depth = 0; current && depth < 5; depth += 1) {
    if ((current as { code?: unknown }).code === 'ER_DUP_ENTRY') return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/**
 * K-21: true when one of the user's plans has run 7 calendar days or has ended. A plan that never ran (no start date,
 * so never approved) does not count; `terminated` after approval counts as ended.
 */
async function isEligible(userId: number, today: string, executor: Executor): Promise<boolean> {
  const plans = await executor
    .select({ status: exercisePlan.status, startDate: exercisePlan.startDate })
    .from(exercisePlan)
    .where(
      and(
        eq(exercisePlan.userId, userId),
        isNotNull(exercisePlan.startDate),
        inArray(exercisePlan.status, ['active', 'suspended', 'under_review', 'completed', 'terminated']),
      ),
    );
  return plans.some(
    (plan) => plan.status === 'completed' || plan.status === 'terminated' || (plan.startDate !== null && today >= addDays(plan.startDate, OFFER_AFTER_DAYS)),
  );
}

/** GET /api/sus/status for one user (own data only, K-2). Never carries the score (K-21). */
export async function readSusStatus(userId: number, now: Date, executor: Executor = db): Promise<SusStatus> {
  const [answered] = await executor.select({ createdAt: susResponse.createdAt }).from(susResponse).where(eq(susResponse.userId, userId)).limit(1);
  if (answered) return { status: 'answered', snoozedUntil: null, answeredAt: answered.createdAt.toISOString() };
  const today = istanbulDate(now);
  if (!(await isEligible(userId, today, executor))) return { status: 'not_offered', snoozedUntil: null, answeredAt: null };
  const [snooze] = await executor.select({ snoozedUntil: susSnooze.snoozedUntil }).from(susSnooze).where(eq(susSnooze.userId, userId)).limit(1);
  // "Sonra" hides the card until the next Istanbul day: from `snoozedUntil` on it is offered again
  if (snooze && snooze.snoozedUntil > today) return { status: 'snoozed', snoozedUntil: snooze.snoozedUntil, answeredAt: null };
  return { status: 'offered', snoozedUntil: null, answeredAt: null };
}

/** True while the Today card shows (K-21): used by GET /api/today. */
export async function readSusOffer(userId: number, now: Date): Promise<boolean> {
  return (await readSusStatus(userId, now)).status === 'offered';
}

/** POST /api/sus/answers: only while `offered` or `snoozed`; answered once only (K-21). */
export async function submitSus(userId: number, body: SubmitSusBody, now: Date): Promise<{ answeredAt: string }> {
  try {
    const { status } = await readSusStatus(userId, now);
    if (status !== 'offered' && status !== 'snoozed') throw new AppError('ERR_INVALID_STATE');
    const score = susScore(body.answers);
    try {
      await db.insert(susResponse).values({ userId, answers: body.answers, score, createdAt: now });
    } catch (error) {
      // The unique user_id: a second answer (also two requests at once) is refused
      if (isDuplicateEntry(error)) throw new AppError('ERR_INVALID_STATE');
      throw error;
    }
    return { answeredAt: now.toISOString() };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('ERR_DB_CONNECTION'); // never the original message (K-26)
  }
}

/** POST /api/sus/snooze: "Sonra" hides the card until the next Istanbul day (K-21). */
export async function snoozeSus(userId: number, now: Date): Promise<{ status: 'snoozed'; snoozedUntil: string }> {
  try {
    const { status } = await readSusStatus(userId, now);
    if (status !== 'offered' && status !== 'snoozed') throw new AppError('ERR_INVALID_STATE');
    const snoozedUntil = addDays(istanbulDate(now), 1);
    await db
      .insert(susSnooze)
      .values({ userId, snoozedUntil, updatedAt: now })
      .onDuplicateKeyUpdate({ set: { snoozedUntil, updatedAt: now } });
    return { status: 'snoozed', snoozedUntil };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('ERR_DB_CONNECTION');
  }
}

/**
 * For the profile data (İP-35a): the user's own answers, item 1 first, and when they were given. Null when not answered.
 * The score is left out: the user never sees it (K-21).
 */
export async function readSusAnswers(userId: number, executor: Executor = db): Promise<{ answers: number[]; answeredAt: string } | null> {
  const [row] = await executor
    .select({ answers: susResponse.answers, createdAt: susResponse.createdAt })
    .from(susResponse)
    .where(eq(susResponse.userId, userId))
    .limit(1);
  return row ? { answers: row.answers, answeredAt: row.createdAt.toISOString() } : null;
}

/** For account deletion (K-22, İP-35a): removes the user's SUS answer and snooze inside the caller's transaction. */
export async function deleteSusData(tx: Executor, userId: number): Promise<void> {
  await tx.delete(susResponse).where(eq(susResponse.userId, userId));
  await tx.delete(susSnooze).where(eq(susSnooze.userId, userId));
}
