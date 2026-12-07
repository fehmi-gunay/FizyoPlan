import { bigint, datetime, mysqlTable, varchar } from 'drizzle-orm/mysql-core';

// KAPSAM § 4.7 K-26 and the data model: operation type, `ERR_` code, time. Never health data, so there is no
// column that could hold it (no message, no user, no request values).
export const errorLog = mysqlTable('ErrorLog', {
  id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
  operation: varchar('operation', { length: 120 }).notNull(),
  code: varchar('code', { length: 40 }).notNull(),
  // UTC, like every stored time (CLAUDE.md "Decisions")
  createdAt: datetime('created_at', { fsp: 3 }).notNull(),
});
