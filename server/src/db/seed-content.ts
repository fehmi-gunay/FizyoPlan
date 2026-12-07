import { z } from 'zod';
import { env } from '../config/env.js';
import { db, pool } from './client.js';
import { assertSeedConfirmed } from './seed-accounts.js';
import { seedContent } from './seed-content-core.js';

// `npm run db:seed-content`: adds the draft clinical lists and rules and the sample exercises (test content) to the
// database the settings point at, only with SEED_CONFIRM=yes. Needs the expert account of `npm run db:seed`. Only
// adds, never updates or deletes (KAPSAM § 7, K-18).

async function main(): Promise<void> {
  assertSeedConfirmed(process.env);

  const parsed = z.object({ SEED_EXPERT_EMAIL: z.email() }).safeParse(process.env);
  if (!parsed.success) {
    throw new Error('Missing or invalid seed settings: SEED_EXPERT_EMAIL');
  }

  const result = await seedContent(db, { expertEmail: parsed.data.SEED_EXPERT_EMAIL, now: new Date() });
  console.log(
    `Content seed finished on ${env.DB_DATABASE}: ${result.listItems} list items, ${result.rules} rules, ` +
      `${result.exercises} exercises added`,
  );
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : 'Content seed failed');
    process.exitCode = 1;
  })
  .finally(() => pool.end());
