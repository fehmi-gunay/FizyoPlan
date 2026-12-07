import { z } from 'zod';
import type { FieldErrors } from '../../api/client.ts';
import { toIsoDate } from '../../components/dateParts.ts';
import { tr } from '../../strings/tr.ts';

const e = tr.auth.errors;

// Client validation mirrors the server (KAPSAM § 4.3 K-1, § 6 field limits). The age rule (18+) is the server's
// alone (ERR_AGE_RESTRICTED): the birthday and the time zone decide it, and one rule in one place cannot disagree.
const name = (required: string, tooLong: string) => z.string().trim().min(1, required).max(50, tooLong);

const email = z.string().trim().min(1, e.emailRequired).max(254, e.emailTooLong).pipe(z.email(e.emailInvalid));

const birthDate = z
  .object({ day: z.string(), month: z.string(), year: z.string() })
  .superRefine((parts, ctx) => {
    if (!parts.day || !parts.month || !parts.year) {
      ctx.addIssue({ code: 'custom', message: e.birthDateIncomplete });
    } else if (toIsoDate(parts) === null) {
      ctx.addIssue({ code: 'custom', message: e.birthDateNoSuchDay });
    }
  });

export const signUpSchema = z.object({
  firstName: name(e.firstNameRequired, e.firstNameTooLong),
  lastName: name(e.lastNameRequired, e.lastNameTooLong),
  birthDate,
  email,
  // At least 8 characters with a letter and a digit (K-1)
  // At most 72 bytes in UTF-8: bcrypt ignores the rest, so the server refuses a longer one
  password: z
    .string()
    .min(8, e.passwordRule)
    .regex(/\p{L}/u, e.passwordRule)
    .regex(/\d/, e.passwordRule)
    .refine((value) => new TextEncoder().encode(value).length <= 72, e.passwordTooLong),
  kvkkConsent: z.boolean().refine((value) => value, e.consentRequired),
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, e.signInPasswordRequired),
});

export type SignUpValues = z.input<typeof signUpSchema>;
export type SignUpOutput = z.output<typeof signUpSchema>;
export type SignInValues = z.input<typeof signInSchema>;
export type SignInOutput = z.output<typeof signInSchema>;

export const signUpOrder = ['firstName', 'lastName', 'birthDate', 'email', 'password', 'kvkkConsent'] as const;
export const signInOrder = ['email', 'password'] as const;

type Reason = FieldErrors[string];

function emailMessage(reason: Reason): string {
  if (reason === 'required') return e.emailRequired;
  return reason === 'too_big' ? e.emailTooLong : e.emailInvalid;
}

// A server field error (`fields`, one of four reasons) → the same message the client check would show
export function signUpFieldMessage(field: string, reason: Reason): string | null {
  switch (field) {
    case 'firstName':
      return reason === 'too_big' ? e.firstNameTooLong : e.firstNameRequired;
    case 'lastName':
      return reason === 'too_big' ? e.lastNameTooLong : e.lastNameRequired;
    case 'birthDate':
      // Missing part → pick all three; older than 100 (too_big) or in the future (invalid) → check it
      return reason === 'required' || reason === 'too_small' ? e.birthDateIncomplete : e.birthDateCheck;
    case 'email':
      return emailMessage(reason);
    case 'password':
      return reason === 'too_big' ? e.passwordTooLong : e.passwordRule;
    case 'kvkkConsent':
      return e.consentRequired;
    default:
      return null;
  }
}

export function signInFieldMessage(field: string, reason: Reason): string | null {
  switch (field) {
    case 'email':
      return emailMessage(reason);
    case 'password':
      return e.signInPasswordRequired;
    default:
      return null;
  }
}
