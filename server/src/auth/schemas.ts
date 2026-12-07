import { z } from 'zod';
import { isCalendarDay } from './age.js';
import { isTooLongForBcrypt } from './credentials.js';

// KAPSAM § 4.3 K-1 and § 6. Only the listed fields are read: any other key (role, status, userId, …) is dropped
// by zod, so it can never reach the database (K-2).

const name = z.string().trim().min(1).max(50);

// Trimmed and lower-case; the same value is stored and looked up. z.email() is the rule the web client uses too.
const email = z
  .string()
  .trim()
  .pipe(z.email().max(254))
  .transform((value) => value.toLowerCase());

// At least 8 characters, a Unicode letter (Turkish letters count) and a digit. The web client uses the same rule.
export const newSecret = z
  .string()
  .min(8)
  .refine((value) => /\p{L}/u.test(value))
  .refine((value) => /\d/.test(value))
  .superRefine((value, ctx) => {
    // Over 72 bytes bcrypt would cut the value: reported as too_big, like a length limit
    if (isTooLongForBcrypt(value)) ctx.addIssue({ code: 'too_big', origin: 'string', maximum: 72, inclusive: true, input: value });
  });

const birthDate = z.string().refine(isCalendarDay);

export const signupBody = z.object({
  firstName: name,
  lastName: name,
  birthDate,
  email,
  password: newSecret,
  // Only the literal `true` is consent (K-1). Not z.literal(true): that reports a missing field as "invalid".
  kvkkConsent: z.boolean().refine((value) => value),
});

// Sign-in does not apply the new-credential rule and never reveals one beyond "required" and the email format: any
// other value, a too long one included, just fails the check (the router answers ERR_INVALID_CREDENTIALS).
export const signinBody = z.object({
  email,
  password: z.string().min(1),
});

export type SignupBody = z.infer<typeof signupBody>;
export type SigninBody = z.infer<typeof signinBody>;
