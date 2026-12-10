import { bigint, date, datetime, json, mysqlTable, uniqueIndex, decimal } from 'drizzle-orm/mysql-core';
import { user } from './user.js';

// KAPSAM § 4.7 K-21 `SusResponse`: the ten answers (1-5, item 1 first) and the score (Denklem 5), once per user (the
// unique `user_id` is the database side of "answered only once"). The score is only for the admin statistics: no
// user-side answer carries it. Deleted with the account (K-22, `deleteSusData`).
export const susResponse = mysqlTable(
  'SusResponse',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    userId: bigint('user_id', { mode: 'number' })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    answers: json('answers').$type<number[]>().notNull(),
    // A multiple of 2.5 between 0 and 100
    score: decimal('score', { precision: 4, scale: 1, mode: 'number' }).notNull(),
    createdAt: datetime('created_at', { fsp: 3 }).notNull(),
  },
  (table) => [uniqueIndex('sus_response_user_uq').on(table.userId)],
);

// "Sonra" (K-21): the first Istanbul calendar day the offer card shows again. One row per user, replaced in place.
export const susSnooze = mysqlTable(
  'SusSnooze',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    userId: bigint('user_id', { mode: 'number' })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    snoozedUntil: date('snoozed_until', { mode: 'string' }).notNull(),
    updatedAt: datetime('updated_at', { fsp: 3 }).notNull(),
  },
  (table) => [uniqueIndex('sus_snooze_user_uq').on(table.userId)],
);
