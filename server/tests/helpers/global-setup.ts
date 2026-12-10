// Runs once before the whole test suite: brings the test database (<DB_NAME>_test) to the latest migration.
// Test files then only empty the tables they used (see test-db.ts).
//
// Parallel worktrees share one test database, so whole `npm test` runs are serialized with a MySQL named lock
// (GET_LOCK): a run holds it on a dedicated connection from before the migration until teardown. MySQL frees a
// named lock when its connection closes, so a crashed or killed run never keeps it.
import type { Connection, RowDataPacket } from 'mysql2/promise';

const LOCK_NAME = 'fizyoplan_test_suite';
const LOCK_TIMEOUT_SECONDS = 1200;

// Drizzle's migrator only applies migrations newer than the newest row in __drizzle_migrations, so rows left by
// another branch's unmerged migrations would make it skip ours. Every run therefore starts from an empty database:
// all tables (including __drizzle_migrations) are dropped, then the migrations rebuild everything.
// Only ever a `_test` database, checked here again right before the drops.
async function emptyTestDatabase(connection: Connection, database: string) {
  if (!database.endsWith('_test')) {
    throw new Error('Test setup refused: will not empty a database that is not a _test database.');
  }
  const [rows] = await connection.query<RowDataPacket[]>(
    'SELECT TABLE_NAME AS name FROM information_schema.tables WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = ?',
    [database, 'BASE TABLE'],
  );
  if (rows.length === 0) return;
  await connection.query('SET FOREIGN_KEY_CHECKS = 0');
  try {
    for (const row of rows) {
      await connection.query('DROP TABLE IF EXISTS ??.??', [database, String(row.name)]);
    }
  } finally {
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
  }
}

export default async function setup() {
  // This process does not get `test.env` from vitest.config.ts; the env module must see the test mode first
  process.env.NODE_ENV = 'test';
  // Only so the env module validates; this process never signs a token
  process.env.JWT_SECRET ??= 'x'.repeat(32);
  const { env } = await import('../../src/config/env.js');
  const { pool } = await import('../../src/db/client.js');
  const { runMigrations } = await import('../../src/db/run-migrations.js');
  const { default: mysql } = await import('mysql2/promise');

  if (!env.DB_DATABASE.endsWith('_test')) {
    throw new Error('Test setup refused: the database is not a _test database.');
  }

  const lockConnection = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_DATABASE,
    allowPublicKeyRetrieval: true,
    enableKeepAlive: true,
  });

  // A dropped connection frees the lock and fails the run anyway; this only stops an unhandled 'error' event
  lockConnection.on('error', () => undefined);

  const release = async () => {
    try {
      await lockConnection.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
    } catch {
      // closing the connection below frees the lock too
    }
    await lockConnection.end().catch(() => undefined);
  };

  try {
    const [free] = await lockConnection.query<RowDataPacket[]>('SELECT IS_FREE_LOCK(?) AS free', [
      LOCK_NAME,
    ]);
    if (Number(free[0]?.free) !== 1) {
      console.log('[test-db-lock] waiting for another test run to finish…');
    }
    const [got] = await lockConnection.query<RowDataPacket[]>('SELECT GET_LOCK(?, ?) AS got', [
      LOCK_NAME,
      LOCK_TIMEOUT_SECONDS,
    ]);
    const result = got[0]?.got as unknown;
    if (result === 0 || result === '0') {
      throw new Error(
        `Test setup failed: another test run held the database lock for ${LOCK_TIMEOUT_SECONDS} s.`,
      );
    }
    if (result !== 1 && result !== '1') {
      throw new Error('Test setup failed: MySQL could not give the database lock (GET_LOCK returned an error).');
    }
    await emptyTestDatabase(lockConnection, env.DB_DATABASE);
    await runMigrations();
  } catch (error) {
    // vitest registers a teardown only when setup returns, so a failed setup must let go itself
    await lockConnection.end().catch(() => undefined);
    await pool.end().catch(() => undefined);
    throw error;
  }
  await pool.end();

  return async () => {
    await release();
  };
}
