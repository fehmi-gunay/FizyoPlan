// Runs once before the whole test suite: brings the test database (<DB_NAME>_test) to the latest migration.
// Test files then only empty the tables they used (see test-db.ts).
export default async function setup() {
  // This process does not get `test.env` from vitest.config.ts; the env module must see the test mode first
  process.env.NODE_ENV = 'test';
  // Only so the env module validates; this process never signs a token
  process.env.JWT_SECRET ??= 'x'.repeat(32);
  const { env } = await import('../../src/config/env.js');
  const { pool } = await import('../../src/db/client.js');
  const { runMigrations } = await import('../../src/db/run-migrations.js');

  if (!env.DB_DATABASE.endsWith('_test')) {
    throw new Error('Test setup refused: the database is not a _test database.');
  }
  try {
    await runMigrations();
  } finally {
    await pool.end();
  }
}
