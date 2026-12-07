import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { verifySecret } from '../../src/auth/credentials.js';
import { seedAccounts, type SeedAccount } from '../../src/db/seed-accounts.js';
import { user } from '../../src/db/schema/user.js';
import { makeTestCredential, resetAuthTables } from '../helpers/auth-app.js';
import { closeTestDb, db } from '../helpers/test-db.js';

// KAPSAM § 3: one admin and one expert account exist from the seed command; running it again changes nothing.

beforeEach(resetAuthTables);
afterAll(closeTestDb);

const NOW = new Date('2027-03-15T10:00:00Z');

function accounts(): { admin: SeedAccount; expert: SeedAccount } {
  return {
    admin: { email: 'admin@example.com', credential: makeTestCredential() },
    expert: { email: 'Expert@Example.com', credential: makeTestCredential() },
  };
}

describe('seedAccounts', () => {
  it('creates an active admin and an active expert with hashed credentials', async () => {
    const given = accounts();

    const result = await seedAccounts(db, given, NOW);

    expect(result).toEqual({ admin: 'created', expert: 'created' });
    const rows = await db.select().from(user).orderBy(user.id);
    expect(rows.map((r) => [r.email, r.role, r.status])).toEqual([
      ['admin@example.com', 'admin', 'active'],
      ['expert@example.com', 'expert', 'active'],
    ]);
    expect(await verifySecret(given.admin.credential, rows[0]!.passwordHash)).toBe(true);
    expect(rows[0]!.passwordHash).not.toContain(given.admin.credential);
  });

  it('is idempotent: a second run leaves existing accounts unchanged, even with another credential', async () => {
    const first = accounts();
    await seedAccounts(db, first, NOW);
    const [before] = await db.select().from(user).where(eq(user.email, 'admin@example.com'));

    const result = await seedAccounts(db, { ...first, admin: { ...first.admin, credential: makeTestCredential() } }, NOW);

    expect(result).toEqual({ admin: 'unchanged', expert: 'unchanged' });
    expect(await db.select().from(user)).toHaveLength(2);
    const [after] = await db.select().from(user).where(eq(user.email, 'admin@example.com'));
    expect(after).toEqual(before);
  });

  it('rejects a credential that breaks the sign-up rule without writing anything', async () => {
    const given = accounts();

    await expect(seedAccounts(db, { ...given, expert: { ...given.expert, credential: 'short' } }, NOW)).rejects.toThrow();

    expect(await db.select().from(user)).toHaveLength(0);
  });
});
