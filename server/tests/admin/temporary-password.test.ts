import { describe, expect, it } from 'vitest';
import { generateTemporaryPassword } from '../../src/admin/accounts.js';
import { newSecret } from '../../src/auth/password-rule.js';

// K-24: the generated temporary value follows the K-1 rule and is not predictable.
describe('generateTemporaryPassword', () => {
  it('always follows the password rule and differs between calls', () => {
    const values = Array.from({ length: 200 }, () => generateTemporaryPassword());
    for (const value of values) expect(newSecret.safeParse(value).success).toBe(true);
    expect(new Set(values).size).toBe(values.length);
  });
});
