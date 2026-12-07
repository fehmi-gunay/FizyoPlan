import { env } from '../config/env.js';
import { pool } from './client.js';
import { runMigrations } from './run-migrations.js';

// Applies every pending migration (see run-migrations.ts).
// Runs with `npm run db:migrate` locally and before the server starts in Docker.
try {
  if (await runMigrations()) {
    console.log(`Migrations applied to ${env.DB_DATABASE}.`);
  } else {
    console.log('No migrations yet, nothing to apply.');
  }
} finally {
  await pool.end();
}
