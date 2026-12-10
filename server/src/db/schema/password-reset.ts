import { bigint, datetime, int, mysqlTable, text, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';

// KAPSAM § 4.3 K-23. One row per email key: the latest reset code asked for that address. A new code overwrites the
// row (the older code is invalid at once). Rows of unknown and closed accounts live here too, so `confirm` never
// shows which accounts exist. There is deliberately no foreign key to `User`, and the address is not stored, only a
// keyed hash of it (`emailKey`). `codeHash` is a keyed hash of the code, never the code. Times are UTC.
export const passwordResetCode = mysqlTable(
  'PasswordResetCode',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    emailKey: varchar('email_key', { length: 64 }).notNull(),
    codeHash: varchar('code_hash', { length: 64 }).notNull(),
    // Space-separated hashes of the codes this one replaced (newest first, at most 16: more than the 15 minutes a code
    // lives allow), so an older code is answered as invalid, not as wrong (K-23)
    previousCodeHashes: text('previous_code_hashes'),
    // Wrong attempts so far; at 5 the code is spent (K-23)
    attempts: int('attempts').notNull().default(0),
    expiresAt: datetime('expires_at', { fsp: 3 }).notNull(),
    usedAt: datetime('used_at', { fsp: 3 }),
    createdAt: datetime('created_at', { fsp: 3 }).notNull(),
  },
  (table) => [uniqueIndex('PasswordResetCode_email_key_unique').on(table.emailKey)],
);
