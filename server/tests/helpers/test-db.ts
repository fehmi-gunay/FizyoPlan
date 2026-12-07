import { gte } from 'drizzle-orm';
import type { MySqlColumn, MySqlTable } from 'drizzle-orm/mysql-core';
import { env } from '../../src/config/env.js';
import { db, pool } from '../../src/db/client.js';

export { db, pool };

type TableWithId = MySqlTable & { id: MySqlColumn };

/**
 * Empties the given tables (only those a test used) in the test database. The migrations were applied once by
 * global-setup.ts. Refuses to run on anything but a `_test` database.
 */
export async function clearTables(...tables: TableWithId[]): Promise<void> {
  if (!env.DB_DATABASE.endsWith('_test')) {
    throw new Error('clearTables refused: the database is not a _test database.');
  }
  for (const table of tables) {
    // `id >= 0` matches every row of the test table; a WHERE is kept so the statement is never unconditional
    await db.delete(table).where(gte(table.id, 0));
  }
}

/** Call from `afterAll`: lets the test process exit. */
export async function closeTestDb(): Promise<void> {
  await pool.end();
}
