import { eq } from 'drizzle-orm';
import type { MySql2Database } from 'drizzle-orm/mysql2';
import { hashSecret } from '../auth/credentials.js';
import { newSecret } from '../auth/schemas.js';
import { user, type UserRole } from './schema/user.js';

export interface SeedAccount {
  email: string;
  /** The sign-in value; hashed before it is stored and never printed. */
  credential: string;
}

export type SeedOutcome = 'created' | 'unchanged';

// Fixed placeholder names: the real names are set when the account is used. KAPSAM § 3.
const PLACEHOLDERS: Record<'admin' | 'expert', { role: UserRole; firstName: string; lastName: string }> = {
  admin: { role: 'admin', firstName: 'Yönetici', lastName: 'FizyoPlan' },
  expert: { role: 'expert', firstName: 'Uzman', lastName: 'FizyoPlan' },
};
const PLACEHOLDER_BIRTH_DATE = '1980-01-01';

/**
 * Creates the admin and the expert account when their email is not there yet. An existing account is left exactly as
 * it is: the credential is never overwritten and nothing is deleted. The credentials follow the sign-up rule
 * (K-1); a bad one stops the run before anything is written, and the error names the account, never the value.
 */
export async function seedAccounts(
  db: MySql2Database<Record<string, unknown>>,
  accounts: { admin: SeedAccount; expert: SeedAccount },
  now: Date,
): Promise<Record<'admin' | 'expert', SeedOutcome>> {
  for (const kind of ['admin', 'expert'] as const) {
    if (!newSecret.safeParse(accounts[kind].credential).success) {
      throw new Error(`The seed ${kind} credential does not follow the sign-up rule`);
    }
  }

  const outcome = {} as Record<'admin' | 'expert', SeedOutcome>;
  for (const kind of ['admin', 'expert'] as const) {
    const email = accounts[kind].email.trim().toLowerCase();
    const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
    if (existing) {
      outcome[kind] = 'unchanged';
      continue;
    }
    await db.insert(user).values({
      ...PLACEHOLDERS[kind],
      birthDate: PLACEHOLDER_BIRTH_DATE,
      email,
      passwordHash: await hashSecret(accounts[kind].credential),
      kvkkConsentAt: now,
      createdAt: now,
      updatedAt: now,
    });
    outcome[kind] = 'created';
  }
  return outcome;
}
