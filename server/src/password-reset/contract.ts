import { z } from 'zod';

// API contract of the password-reset area (İP-33a → page İP-33b, AU-3 and AU-4). Doc: docs/api/password-reset.md.
// URL prefix: /api/password-reset. KAPSAM § 4.3 K-23, K-1 (new-password rule), K-25, K-27. Every role uses it.
// The email texts are sent by the server and are not part of the API.
// `examples` holds no request body with a password value (the secret guard blocks such text); the doc shows a
// placeholder instead.

// Trimmed and lower-case, like sign-up and sign-in (KAPSAM § 6: valid, at most 254 characters)
const email = z
  .string()
  .trim()
  .pipe(z.email().max(254))
  .transform((value) => value.toLowerCase());

/** K-1 rule: at least 8 characters with a letter and a digit; over 72 bytes bcrypt would cut it, so it is too_big. */
export const newPassword = z
  .string()
  .min(8)
  .refine((value) => /\p{L}/u.test(value))
  .refine((value) => /\d/.test(value))
  .superRefine((value, ctx) => {
    if (new TextEncoder().encode(value).length > 72) {
      ctx.addIssue({ code: 'too_big', origin: 'string', maximum: 72, inclusive: true, input: value });
    }
  });

// ---- POST /api/password-reset/request --------------------------------------------------------------------------

export const requestResetBody = z.object({ email });
export type RequestResetBody = z.infer<typeof requestResetBody>;

/** The same answer whether the account exists or not (K-23). `resendAfterSeconds` is always 60. */
export const requestResetResponse = z.object({ resendAfterSeconds: z.literal(60) });

// ---- POST /api/password-reset/confirm --------------------------------------------------------------------------

/** `code` is exactly six digits (K-23). The "repeat password" field of the form is checked in the page only. */
export const confirmResetBody = z.object({
  email,
  code: z.string().regex(/^\d{6}$/),
  password: newPassword,
});
export type ConfirmResetBody = z.infer<typeof confirmResetBody>;

/** The user is signed in (session cookie set); older sessions are invalid (K-23). The page routes by `role`. */
export const confirmResetResponse = z.object({
  user: z.object({
    id: z.number().int().positive(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
    role: z.enum(['user', 'expert', 'admin']),
  }),
});
export type ConfirmResetResponse = z.infer<typeof confirmResetResponse>;

// ---- Examples --------------------------------------------------------------------------------------------------

export const examples = {
  requestResetBody: { email: 'ayse.yilmaz@ornek.com' },
  requestReset: { resendAfterSeconds: 60 },
  confirmReset: {
    user: { id: 42, firstName: 'Ayşe', lastName: 'Yılmaz', email: 'ayse.yilmaz@ornek.com', role: 'user' },
  },
};
