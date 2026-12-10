import { and, asc, count, desc, eq, gte, like, lt, or, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/mysql-core';
import { Router, type Request } from 'express';
import { istanbulToday } from '../auth/age.js';
import { hashSecret } from '../auth/credentials.js';
import { purgeOldLoginLogs, writeLoginLog } from '../auth/login-log.js';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { defaultMailSender, logMailFailure } from '../auth/welcome-mail.js';
import { db } from '../db/client.js';
import { exercise, exerciseVersion } from '../db/schema/exercise.js';
import { loginLog } from '../db/schema/login-log.js';
import { exercisePlan } from '../db/schema/plan.js';
import { user } from '../db/schema/user.js';
import { AppError } from '../errors/app-error.js';
import type { MailSender } from '../mail/index.js';
import { temporaryPasswordMail } from '../mail/texts/admin.js';
import { validate } from '../middleware/validate.js';
import { displayNameOf, generateTemporaryPassword, listUsers, loadExpert } from './accounts.js';
import {
  createExpertBody,
  expertIdParams,
  loginLogsQuery,
  usersQuery,
  type CreateExpertBody,
  type LoginLogsQuery,
  type OverviewResponse,
  type UsersQuery,
} from './contract.js';

export interface AdminRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
  /** Sends the temporary password; the real server uses SMTP, tests inject the fake. */
  mail?: MailSender;
  /** Makes a temporary password; the real server uses the random generator, tests inject a fixed one. */
  generateTemporary?: () => string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
// Europe/Istanbul has been UTC+3 all year since 2016 (K-10)
const ISTANBUL_OFFSET = '+03:00';
const DEFAULT_LOG_DAYS = 7;

/** The first instant of an Istanbul calendar day. */
function dayStart(day: string): Date {
  return new Date(`${day}T00:00:00${ISTANBUL_OFFSET}`);
}

function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function isDuplicateKey(err: unknown): boolean {
  for (let current = err, depth = 0; current && depth < 5; depth += 1) {
    if ((current as { code?: unknown }).code === 'ER_DUP_ENTRY') return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

/** Routes of the "admin" area, mounted at /api/admin in routes.ts. Admin only (K-2, KAPSAM § 9.4). */
export function createAdminRouter({ now, mail, generateTemporary = generateTemporaryPassword }: AdminRouterDeps): Router {
  const router = Router();
  const sender = (): MailSender => mail ?? defaultMailSender();

  // Every route here: a valid session (and no temporary password standing), then the role `admin` (K-2)
  const adminOnly = [requireAuth, requireRole('admin')];

  /** Sends the temporary password after the account is stored; a failure keeps the account (docs/api/admin.md). */
  async function sendTemporaryPassword(to: string, firstName: string, password: string): Promise<void> {
    const { subject, text } = temporaryPasswordMail(firstName, password);
    try {
      await sender().send({ to, subject, text });
    } catch {
      logMailFailure('temporary_password_mail');
      throw new AppError('ERR_EMAIL_NOT_SENT');
    }
  }

  router.get('/overview', ...adminOnly, async (_req, res) => {
    const current = now();
    const today = istanbulToday(current);
    const from = dayStart(today);
    const to = dayStart(addDays(today, 1));

    const roleRows = await db.select({ role: user.role, n: count() }).from(user).groupBy(user.role);
    const roleCount = (role: string) => Number(roleRows.find((row) => row.role === role)?.n ?? 0);

    const statusRows = await db.select({ status: exercisePlan.status, n: count() }).from(exercisePlan).groupBy(exercisePlan.status);
    const statusCount = (status: string) => Number(statusRows.find((row) => row.status === status)?.n ?? 0);

    const [todayPlans] = await db
      .select({ n: count(), last: sql<Date | null>`max(${exercisePlan.createdAt})`.mapWith(exercisePlan.createdAt) })
      .from(exercisePlan)
      .where(and(gte(exercisePlan.createdAt, from), lt(exercisePlan.createdAt, to)));

    // The current version of an exercise is its highest one (K-16). Approved = that version is approved and the
    // approval was not removed; everything else waits for an expert.
    // DECISION: an exercise whose approval was removed — chose to count it as awaiting over leaving it out because it needs a new approval before it can be used again; KAPSAM silent
    const [exerciseCounts] = await db
      .select({
        total: count(),
        approved: sql<number>`coalesce(sum(${exerciseVersion.approved} and not ${exercise.approvalRemoved}), 0)`,
      })
      .from(exerciseVersion)
      .innerJoin(exercise, eq(exercise.id, exerciseVersion.exerciseId))
      .where(
        sql`${exerciseVersion.version} = (select max(v.version) from ${exerciseVersion} v where v.exercise_id = ${exerciseVersion.exerciseId})`,
      );
    const exerciseTotal = Number(exerciseCounts?.total ?? 0);
    const exerciseApproved = Number(exerciseCounts?.approved ?? 0);

    const body: OverviewResponse = {
      today,
      accounts: { users: roleCount('user'), experts: roleCount('expert'), admins: roleCount('admin') },
      plans: { active: statusCount('active'), suspended: statusCount('suspended'), pendingApproval: statusCount('pending_approval') },
      plansToday: { count: Number(todayPlans?.n ?? 0), lastCreatedAt: todayPlans?.last ? todayPlans.last.toISOString() : null },
      exercises: { approved: exerciseApproved, pending: exerciseTotal - exerciseApproved },
    };
    res.json(body);
  });

  router.get('/users', ...adminOnly, validate({ query: usersQuery }), async (req, res) => {
    res.json(await listUsers(req.query as unknown as UsersQuery));
  });

  router.post('/experts', ...adminOnly, validate({ body: createExpertBody }), async (req, res) => {
    const body = req.body as CreateExpertBody;
    const current = now();
    const admin = req.authUser!;
    const temporaryPassword = generateTemporary();
    const passwordHash = await hashSecret(temporaryPassword);

    let expertId: number;
    try {
      expertId = await db.transaction(async (tx) => {
        // `role`, `status` and the flag are set here, never read from the body (K-2)
        const [created] = await tx.insert(user).values({
          title: body.title ? body.title : null,
          firstName: body.firstName,
          lastName: body.lastName,
          // Fixed placeholder, as the seed does for staff accounts
          birthDate: '1980-01-01',
          email: body.email,
          passwordHash,
          role: 'expert',
          mustChangePassword: true,
          createdAt: current,
          updatedAt: current,
        });
        await writeLoginLog(tx, req, current, {
          userId: created.insertId,
          subject: 'user',
          event: 'expert_created',
          result: 'success',
          actorId: admin.id,
        });
        return created.insertId;
      });
    } catch (err) {
      if (isDuplicateKey(err)) throw new AppError('ERR_EMAIL_EXISTS');
      throw err;
    }

    // After the commit: a failed email leaves the account (ERR_EMAIL_NOT_SENT), "resend" repairs it
    await sendTemporaryPassword(body.email, body.firstName, temporaryPassword);
    res.status(201).json(await loadExpert(expertId));
  });

  router.get('/experts/:id', ...adminOnly, validate({ params: expertIdParams }), async (req, res) => {
    const { id } = req.params as unknown as { id: number };
    const found = await loadExpert(id);
    if (!found) throw new AppError('ERR_NOT_FOUND');
    res.json(found);
  });

  router.post('/experts/:id/resend-password', ...adminOnly, validate({ params: expertIdParams }), async (req, res) => {
    const { id } = req.params as unknown as { id: number };
    const [account] = await db
      .select({ email: user.email, firstName: user.firstName, status: user.status, mustChangePassword: user.mustChangePassword })
      .from(user)
      .where(and(eq(user.id, id), eq(user.role, 'expert')))
      .limit(1);
    if (!account) throw new AppError('ERR_NOT_FOUND');
    if (!account.mustChangePassword || account.status !== 'active') throw new AppError('ERR_INVALID_STATE');

    // Sent first: when the email cannot be sent the old temporary password stays valid
    const temporaryPassword = generateTemporary();
    await sendTemporaryPassword(account.email, account.firstName, temporaryPassword);
    const passwordHash = await hashSecret(temporaryPassword);
    const [changed] = await db
      .update(user)
      .set({ passwordHash, sessionVersion: sql`${user.sessionVersion} + 1`, updatedAt: now() })
      .where(and(eq(user.id, id), eq(user.mustChangePassword, true), eq(user.status, 'active')));
    if (changed.affectedRows === 0) throw new AppError('ERR_INVALID_STATE');
    await writeLoginLog(db, req, now(), {
      userId: id,
      subject: 'user',
      event: 'expert_password_resent',
      result: 'success',
      actorId: req.authUser!.id,
    });
    res.json(await loadExpert(id));
  });

  router.post('/experts/:id/deactivate', ...adminOnly, validate({ params: expertIdParams }), async (req, res) => {
    await changeStatus(req, 'deactivated');
    res.json(await loadExpert((req.params as unknown as { id: number }).id));
  });

  router.post('/experts/:id/reactivate', ...adminOnly, validate({ params: expertIdParams }), async (req, res) => {
    await changeStatus(req, 'active');
    res.json(await loadExpert((req.params as unknown as { id: number }).id));
  });

  /** K-24: closes or reopens an expert account; closing ends every session at once. Never a delete. */
  async function changeStatus(req: Request, target: 'active' | 'deactivated'): Promise<void> {
    const { id } = req.params as unknown as { id: number };
    const current = now();
    const from = target === 'deactivated' ? 'active' : 'deactivated';
    await db.transaction(async (tx) => {
      const [changed] = await tx
        .update(user)
        .set({
          status: target,
          // Deactivating raises the session version: the expert's sessions end at once
          ...(target === 'deactivated' ? { sessionVersion: sql`${user.sessionVersion} + 1` } : {}),
          updatedAt: current,
        })
        .where(and(eq(user.id, id), eq(user.role, 'expert'), eq(user.status, from)));
      if (changed.affectedRows === 0) {
        const [exists] = await tx.select({ id: user.id }).from(user).where(and(eq(user.id, id), eq(user.role, 'expert'))).limit(1);
        throw new AppError(exists ? 'ERR_INVALID_STATE' : 'ERR_NOT_FOUND');
      }
      await writeLoginLog(tx, req, current, {
        userId: id,
        subject: 'user',
        event: target === 'deactivated' ? 'expert_deactivated' : 'expert_reactivated',
        result: 'success',
        actorId: req.authUser!.id,
      });
    });
  }

  router.get('/login-logs', ...adminOnly, validate({ query: loginLogsQuery }), async (req, res) => {
    const query = req.query as unknown as LoginLogsQuery;
    const current = now();
    // K-25: kept 1 year
    await purgeOldLoginLogs(current);

    const today = istanbulToday(current);
    const toDay = query.to ?? today;
    const fromDay = query.from ?? addDays(toDay, -(DEFAULT_LOG_DAYS - 1));
    // `to` is included: up to the start of the next day
    const range = [gte(loginLog.createdAt, dayStart(fromDay)), lt(loginLog.createdAt, dayStart(addDays(toDay, 1)))];

    const subject = alias(user, 'subject_user');
    const actor = alias(user, 'actor');
    const shared: SQL[] = [...range];
    if (query.q) {
      const pattern = likePattern(query.q);
      shared.push(
        or(
          like(subject.firstName, pattern),
          like(subject.lastName, pattern),
          like(subject.email, pattern),
          like(sql`concat(${subject.firstName}, ' ', ${subject.lastName})`, pattern),
        )!,
      );
    }
    if (query.event !== 'all') shared.push(eq(loginLog.event, query.event));
    const listConditions = query.result === 'all' ? shared : [...shared, eq(loginLog.result, query.result)];

    const direction = query.order === 'asc' ? asc : desc;
    const rows = await db
      .select({
        id: loginLog.id,
        at: loginLog.createdAt,
        subject: loginLog.subject,
        event: loginLog.event,
        result: loginLog.result,
        failureReason: loginLog.failureReason,
        ip: loginLog.ip,
        userTitle: subject.title,
        userFirstName: subject.firstName,
        userLastName: subject.lastName,
        userRole: subject.role,
        actorTitle: actor.title,
        actorFirstName: actor.firstName,
        actorLastName: actor.lastName,
      })
      .from(loginLog)
      .leftJoin(subject, eq(loginLog.userId, subject.id))
      .leftJoin(actor, eq(loginLog.actorId, actor.id))
      .where(and(...listConditions))
      .orderBy(direction(loginLog.createdAt), direction(loginLog.id))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize);

    const [totalRow] = await db
      .select({ n: count() })
      .from(loginLog)
      .leftJoin(subject, eq(loginLog.userId, subject.id))
      .where(and(...listConditions));
    const [failureRow] = await db
      .select({ n: count() })
      .from(loginLog)
      .leftJoin(subject, eq(loginLog.userId, subject.id))
      .where(and(...shared, eq(loginLog.result, 'failure')));

    res.json({
      items: rows.map((row) => {
        const known = row.subject === 'user' && row.userFirstName !== null;
        return {
          id: row.id,
          at: row.at.toISOString(),
          // A `user` row whose account is gone is shown as a deleted user
          subject: row.subject === 'user' && !known ? 'deleted_user' : row.subject,
          user: known
            ? {
                displayName: displayNameOf({ title: row.userTitle, firstName: row.userFirstName!, lastName: row.userLastName ?? '' }),
                role: row.userRole!,
              }
            : null,
          event: row.event,
          result: row.result,
          failureReason: row.result === 'failure' ? row.failureReason : null,
          actor:
            row.actorFirstName !== null
              ? { displayName: displayNameOf({ title: row.actorTitle, firstName: row.actorFirstName, lastName: row.actorLastName ?? '' }) }
              : null,
          ip: row.ip,
        };
      }),
      page: query.page,
      pageSize: query.pageSize,
      total: Number(totalRow?.n ?? 0),
      summary: { from: fromDay, to: toDay, failureCount: Number(failureRow?.n ?? 0) },
    });
  });

  return router;
}
