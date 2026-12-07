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

/** The seed writes accounts, so it runs only when asked for explicitly (KAPSAM § 3), whatever NODE_ENV says. */
export function assertSeedConfirmed(settings: Record<string, string | undefined>): void {
  if (settings.SEED_CONFIRM !== 'yes') {
    throw new Error('The seed did not run: set SEED_CONFIRM=yes to confirm it');
  }
}

/** The example settings file ships values like `change-me-…`; a real account never gets one. */
function isExampleValue(credential: string): boolean {
  return credential.toLowerCase().includes('change-me');
}

/**
 * Creates the admin and the expert account when their email is not there yet. An existing account is left exactly as
 * it is: the credential is never overwritten and nothing is deleted. The credentials follow the sign-up rule
 * (K-1) and are not example values; a bad one stops the run before anything is written, and the error names the
 * account, never the value. New accounts must change the value at first sign-in and have no KVKK consent time.
 */
export async function seedAccounts(
  db: MySql2Database<Record<string, unknown>>,
  accounts: { admin: SeedAccount; expert: SeedAccount },
  now: Date,
): Promise<Record<'admin' | 'expert', SeedOutcome>> {
  for (const kind of ['admin', 'expert'] as const) {
    if (isExampleValue(accounts[kind].credential)) {
      throw new Error(`The seed ${kind} credential is an example value: set your own`);
    }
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
      mustChangePassword: true,
      kvkkConsentAt: null,
      createdAt: now,
      updatedAt: now,
    });
    outcome[kind] = 'created';
  }
  return outcome;
}
