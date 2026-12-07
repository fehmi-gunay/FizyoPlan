import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { db } from './client.js';

// server/drizzle holds the migrations written by `npm run db:generate`
const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url));

/** Applies every pending migration to the database the client points at. Returns false when there are none yet. */
export async function runMigrations(): Promise<boolean> {
  if (!existsSync(`${migrationsFolder}/meta/_journal.json`)) return false;
  await migrate(db, { migrationsFolder });
  return true;
}
