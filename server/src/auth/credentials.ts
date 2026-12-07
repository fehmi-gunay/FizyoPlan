import { compare, hash, hashSync, truncates } from 'bcryptjs';
import { env } from '../config/env.js';

// bcrypt cost 12 is the live setting; tests use the lowest cost so the suite stays fast.
const COST = env.NODE_ENV === 'test' ? 4 : 12;

export function hashSecret(plain: string): Promise<string> {
  return hash(plain, COST);
}

export function verifySecret(plain: string, storedHash: string): Promise<boolean> {
  return compare(plain, storedHash);
}

// An unknown email still costs one bcrypt compare, so the answer time does not tell an unknown email from a wrong
// value (KAPSAM § 4.3 K-2). Computed once, with the same cost as real hashes.
const dummyHash = hashSync('dummy-value-never-matches', COST);

export async function spendCompareTime(plain: string): Promise<void> {
  await compare(plain, dummyHash);
}

/** bcrypt only reads the first 72 bytes; a longer value would be silently cut, so it is refused instead. */
export function isTooLongForBcrypt(plain: string): boolean {
  return truncates(plain);
}
