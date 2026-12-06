import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { env } from '../config/env.js';
import { db, pool } from './client.js';

// Applies every pending migration in server/drizzle (written by `npm run db:generate`).
// Runs with `npm run db:migrate` locally and before the server starts in Docker.
const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

try {
  if (!existsSync(`${migrationsFolder}/meta/_journal.json`)) {
    console.log('No migrations yet, nothing to apply.');
  } else {
    await migrate(db, { migrationsFolder });
    console.log(`Migrations applied to ${env.DB_DATABASE}.`);
  }
} finally {
  await pool.end();
}
