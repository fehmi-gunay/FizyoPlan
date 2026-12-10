import { z } from 'zod';

// KAPSAM § 4.3 K-1 and § 6: the one rule for a new login secret. Zod only (no database, no bcrypt), so the auth
// area, the admin contract and the seed all import the same schema.

/** bcrypt only reads the first 72 bytes; a longer value would be silently cut, so it is refused instead. */
const MAX_BYTES = 72;

// At least 8 characters, a Unicode letter (Turkish letters count) and a digit. The web client uses the same rule.
export const newSecret = z
  .string()
  .min(8)
  .refine((value) => /\p{L}/u.test(value))
  .refine((value) => /\d/.test(value))
  .superRefine((value, ctx) => {
    // Over 72 bytes bcrypt would cut the value: reported as too_big, like a length limit
    if (new TextEncoder().encode(value).length > MAX_BYTES) {
      ctx.addIssue({ code: 'too_big', origin: 'string', maximum: MAX_BYTES, inclusive: true, input: value });
    }
  });
