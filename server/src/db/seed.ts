import { z } from 'zod';
import { env } from '../config/env.js';
import { db, pool } from './client.js';
import { assertSeedConfirmed, seedAccounts } from './seed-accounts.js';

// `npm run db:seed`: creates the admin and the expert account of the database the settings point at, from the SEED_*
// settings, only with SEED_CONFIRM=yes. Never overwrites, never deletes (KAPSAM § 3).

async function main(): Promise<void> {
  assertSeedConfirmed(process.env);

  const parsed = z
    .object({
      SEED_ADMIN_EMAIL: z.email(),
      SEED_ADMIN_PASSWORD: z.string().min(1),
      SEED_EXPERT_EMAIL: z.email(),
      SEED_EXPERT_PASSWORD: z.string().min(1),
    })
    .safeParse(process.env);
  if (!parsed.success) {
    // Only variable names are printed, never values
    const names = parsed.error.issues.map((issue) => issue.path.join('.'));
    throw new Error(`Missing or invalid seed settings: ${names.join(', ')}`);
  }
  const values = parsed.data;

  const result = await seedAccounts(
    db,
    {
      admin: { email: values.SEED_ADMIN_EMAIL, credential: values.SEED_ADMIN_PASSWORD },
      expert: { email: values.SEED_EXPERT_EMAIL, credential: values.SEED_EXPERT_PASSWORD },
    },
    new Date(),
  );
  console.log(`Seed finished on ${env.DB_DATABASE}: admin ${result.admin}, expert ${result.expert}`);
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : 'Seed failed');
    process.exitCode = 1;
  })
  .finally(() => pool.end());
