import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';
import * as schema from './schema/index.js';

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_DATABASE,
  connectionLimit: 10,
  // MySQL 8.4 uses caching_sha2_password; without TLS the first sign-in needs the server's RSA key. MySQL is
  // only reachable on 127.0.0.1 and the Compose network on the same machine, so there is no network path to
  // tamper with the key.
  allowPublicKeyRetrieval: true,
  // Dates are stored and read as UTC; KAPSAM § 4.4 K-10 day boundaries are computed in Europe/Istanbul in code
  timezone: 'Z',
});

export const db = drizzle({ client: pool, schema, mode: 'default' });

/** Throws when the database cannot answer a trivial query. */
export async function pingDb(): Promise<void> {
  await db.execute(sql`select 1`);
}
