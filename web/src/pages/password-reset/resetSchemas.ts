import { z } from 'zod';
import type { FieldErrors } from '../../api/client.ts';
import { tr } from '../../strings/tr.ts';

const e = tr.auth.errors;
const c = tr.reset.confirm.errors;

// Same email rule as AU-1/AU-2 (K-1, § 6 limits)
const email = z.string().trim().min(1, e.emailRequired).max(254, e.emailTooLong).pipe(z.email(e.emailInvalid));

export const requestSchema = z.object({ email });
export type RequestValues = z.input<typeof requestSchema>;
export type RequestOutput = z.output<typeof requestSchema>;

// New password: K-1 rule, same texts as AU-1; at most 72 bytes in UTF-8
const password = z
  .string()
  .min(8, e.passwordRule)
  .regex(/\p{L}/u, e.passwordRule)
  .regex(/\d/, e.passwordRule)
  .refine((value) => new TextEncoder().encode(value).length <= 72, e.passwordTooLong);

export const confirmSchema = z
  .object({
    // Spaces are dropped: a pasted "123 456" works
    code: z
      .string()
      .transform((value) => value.replace(/\s+/g, ''))
      .pipe(z.string().min(1, c.codeRequired).regex(/^\d{6}$/, c.codeFormat)),
    password,
    passwordRepeat: z.string().min(1, c.passwordRepeatRequired),
  })
  .refine((values) => values.password === values.passwordRepeat, {
    path: ['passwordRepeat'],
    message: c.passwordRepeatDiffers,
  });
export type ConfirmValues = z.input<typeof confirmSchema>;
export type ConfirmOutput = z.output<typeof confirmSchema>;

export const confirmOrder = ['code', 'password', 'passwordRepeat'] as const;

type Reason = FieldErrors[string];

export function requestFieldMessage(field: string, reason: Reason): string | null {
  if (field !== 'email') return null;
  if (reason === 'required') return e.emailRequired;
  return reason === 'too_big' ? e.emailTooLong : e.emailInvalid;
}

// A server field error → the message the client check would show (`email` is never a form field on AU-4)
export function confirmFieldMessage(field: string, reason: Reason): string | null {
  switch (field) {
    case 'code':
      return reason === 'required' ? c.codeRequired : c.codeFormat;
    case 'password':
      return reason === 'too_big' ? e.passwordTooLong : e.passwordRule;
    default:
      return null;
  }
}
