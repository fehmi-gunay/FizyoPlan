import { randomInt } from 'node:crypto';
import { and, asc, desc, eq, like, or, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/mysql-core';
import { newSecret } from '../auth/password-rule.js';
import { db } from '../db/client.js';
import { loginLog } from '../db/schema/login-log.js';
import { user } from '../db/schema/user.js';
import type { ExpertResponse, UsersQuery } from './contract.js';

/** Title, first name and last name joined with spaces ("Fzt. Selin Koç"); the title is left out when empty. */
export function displayNameOf(row: { title: string | null; firstName: string; lastName: string }): string {
  return [row.title, row.firstName, row.lastName].filter((part): part is string => !!part).join(' ');
}

// Letters and digits without the look-alikes (0 O 1 l I): the temporary password is read from an email and typed
const LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const TEMPORARY_LENGTH = 12;

/** A random temporary password that follows the K-1 rule (letters and at least one digit). */
export function generateTemporaryPassword(): string {
  const pick = (alphabet: string) => alphabet[randomInt(alphabet.length)]!;
  const chars = [pick(LETTERS), pick(DIGITS)];
  while (chars.length < TEMPORARY_LENGTH) chars.push(pick(LETTERS + DIGITS));
  // Fisher-Yates shuffle, so the digit is not always second
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  const value = chars.join('');
  if (!newSecret.safeParse(value).success) throw new Error('generated password breaks the rule');
  return value;
}

/** Escapes `%`, `_` and the escape character so a typed search text is matched literally. */
function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

/** The newest successful sign-in of the account (null when none is kept; the log keeps 1 year, K-25). */
const lastSignInAt = sql<Date | null>`(select max(${loginLog.createdAt}) from ${loginLog} where ${loginLog.userId} = ${user.id} and ${loginLog.event} = 'sign_in' and ${loginLog.result} = 'success')`.mapWith(loginLog.createdAt);

export async function listUsers(query: UsersQuery) {
  const conditions: SQL[] = [];
  if (query.q) {
    const pattern = likePattern(query.q);
    conditions.push(
      or(
        like(user.firstName, pattern),
        like(user.lastName, pattern),
        like(user.email, pattern),
        like(sql`concat(${user.firstName}, ' ', ${user.lastName})`, pattern),
      )!,
    );
  }
  if (query.role !== 'all') conditions.push(eq(user.role, query.role));
  if (query.account === 'open') conditions.push(eq(user.status, 'active'));
  if (query.account === 'closed') conditions.push(eq(user.status, 'deactivated'));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const direction = query.order === 'asc' ? asc : desc;
  const orderBy =
    query.sort === 'name'
      ? [direction(user.lastName), direction(user.firstName), direction(user.id)]
      : query.sort === 'lastSignInAt'
        ? [direction(lastSignInAt), direction(user.id)]
        : [direction(user.createdAt), direction(user.id)];

  const rows = await db
    .select({
      id: user.id,
      title: user.title,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      lastSignInAt,
      status: user.status,
      mustChangePassword: user.mustChangePassword,
    })
    .from(user)
    .where(where)
    .orderBy(...orderBy)
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  const [{ total } = { total: 0 }] = await db.select({ total: sql<number>`count(*)` }).from(user).where(where);

  const summaryRows = await db.select({ role: user.role, count: sql<number>`count(*)` }).from(user).groupBy(user.role);
  const countOf = (role: string) => Number(summaryRows.find((row) => row.role === role)?.count ?? 0);
  const summary = { users: countOf('user'), experts: countOf('expert'), admins: countOf('admin') };

  return {
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      role: row.role,
      createdAt: row.createdAt.toISOString(),
      lastSignInAt: row.lastSignInAt ? row.lastSignInAt.toISOString() : null,
      active: row.status === 'active',
      firstSignInPending: row.mustChangePassword,
    })),
    page: query.page,
    pageSize: query.pageSize,
    total: Number(total),
    summary: { total: summary.users + summary.experts + summary.admins, ...summary },
  };
}

/** The expert (role `expert` only) as AD-3 shows it; null when there is none with this id. */
export async function loadExpert(id: number): Promise<ExpertResponse | null> {
  const [row] = await db
    .select({
      id: user.id,
      title: user.title,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      status: user.status,
      mustChangePassword: user.mustChangePassword,
      createdAt: user.createdAt,
      lastSignInAt,
    })
    .from(user)
    .where(and(eq(user.id, id), eq(user.role, 'expert')))
    .limit(1);
  if (!row) return null;

  const actor = alias(user, 'actor');
  const actorOf = async (event: 'expert_created' | 'expert_deactivated', newest: boolean) => {
    const [found] = await db
      .select({ at: loginLog.createdAt, title: actor.title, firstName: actor.firstName, lastName: actor.lastName })
      .from(loginLog)
      .leftJoin(actor, eq(loginLog.actorId, actor.id))
      .where(and(eq(loginLog.userId, id), eq(loginLog.event, event)))
      .orderBy(newest ? desc(loginLog.id) : asc(loginLog.id))
      .limit(1);
    return found;
  };
  const person = (found: { firstName: string | null; lastName: string | null; title: string | null } | undefined) =>
    found?.firstName ? { displayName: displayNameOf({ title: found.title, firstName: found.firstName, lastName: found.lastName ?? '' }) } : null;

  const created = await actorOf('expert_created', false);
  const closed = row.status === 'deactivated' ? await actorOf('expert_deactivated', true) : undefined;

  return {
    id: row.id,
    title: row.title,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    role: 'expert',
    active: row.status === 'active',
    firstSignInPending: row.mustChangePassword,
    createdAt: row.createdAt.toISOString(),
    createdBy: person(created),
    lastSignInAt: row.lastSignInAt ? row.lastSignInAt.toISOString() : null,
    deactivatedBy: person(closed),
    deactivatedAt: closed ? closed.at.toISOString() : null,
  };
}
