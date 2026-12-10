import { bigint, datetime, index, mysqlEnum, mysqlTable, varchar } from 'drizzle-orm/mysql-core';
import { user } from './user.js';

export const LOGIN_EVENTS = [
  'sign_in',
  'sign_out',
  'password_reset_requested',
  'password_reset',
  'password_set',
  'expert_created',
  'expert_deactivated',
  'expert_reactivated',
  'expert_password_resent',
] as const;
export type LoginEvent = (typeof LOGIN_EVENTS)[number];

// KAPSAM § 4.3 K-25. No health data, no password, no token, and not the email that was typed (§ 4.1 `LoginLog`).
// `subject` says who the row is about, because a null `user_id` alone cannot tell an unknown email from a deleted
// user: `user` (user_id set), `unknown_email` (failed sign-in with an email that has no account) or `deleted_user`
// (set when the account is deleted, K-22, İP-35a). The key is ON DELETE SET NULL so a deleted account never blocks.
export const LOGIN_SUBJECTS = ['user', 'unknown_email', 'deleted_user'] as const;
export type LoginSubject = (typeof LOGIN_SUBJECTS)[number];

// Why a failed row failed (design § 37). Null for a successful row.
export const LOGIN_FAILURE_REASONS = [
  'wrong_password',
  'unknown_account',
  'account_closed',
  'rate_limited',
  'wrong_code',
  'code_expired',
] as const;
export type LoginFailureReason = (typeof LOGIN_FAILURE_REASONS)[number];

// Rows older than this are deleted (K-25: kept 1 year)
export const LOGIN_LOG_RETENTION_DAYS = 365;

export const loginLog = mysqlTable(
  'LoginLog',
  {
  id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).references(() => user.id, { onDelete: 'set null' }),
  subject: mysqlEnum('subject', LOGIN_SUBJECTS).notNull(),
  event: mysqlEnum('event', LOGIN_EVENTS).notNull(),
  result: mysqlEnum('result', ['success', 'failure']).notNull(),
  failureReason: mysqlEnum('failure_reason', LOGIN_FAILURE_REASONS),
  // The admin who did an `expert_*` event (K-24, K-25); null for every other event
  actorId: bigint('actor_id', { mode: 'number' }).references(() => user.id, { onDelete: 'set null' }),
  // IPv6 text form is at most 45 characters
  ip: varchar('ip', { length: 45 }).notNull(),
  createdAt: datetime('created_at', { fsp: 3 }).notNull(),
  },
  (table) => [index('login_log_created_at_idx').on(table.createdAt)],
);
