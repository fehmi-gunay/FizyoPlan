import { bigint, datetime, mysqlEnum, mysqlTable, varchar } from 'drizzle-orm/mysql-core';
import { user } from './user.js';

export const LOGIN_EVENTS = ['sign_in', 'sign_out', 'password_reset', 'expert_account_change'] as const;
export type LoginEvent = (typeof LOGIN_EVENTS)[number];

// KAPSAM § 4.3 K-25. No health data, no password, no token, and not the email that was typed: a failed sign-in
// with an unknown email has `user_id` null.
export const loginLog = mysqlTable('LoginLog', {
  id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).references(() => user.id),
  event: mysqlEnum('event', LOGIN_EVENTS).notNull(),
  result: mysqlEnum('result', ['success', 'failure']).notNull(),
  // IPv6 text form is at most 45 characters
  ip: varchar('ip', { length: 45 }).notNull(),
  createdAt: datetime('created_at', { fsp: 3 }).notNull(),
});
