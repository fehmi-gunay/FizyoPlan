import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

// KAPSAM § 4.3 K-23. The email and the code are never stored: only keyed hashes (HMAC-SHA256 with the server secret).
// Everything here is pure apart from the random code.

export const CODE_LIFETIME_MS = 15 * 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const RESEND_AFTER_SECONDS = 60;

function hmac(label: string, value: string): string {
  return createHmac('sha256', env.JWT_SECRET).update(`${label}:${value}`).digest('hex');
}

/** What the row is found by: a keyed hash of the (trimmed, lower-case) address. Also used by account deletion. */
export function emailKeyOf(email: string): string {
  return hmac('reset-email', email);
}

/** A random 6-digit code, leading zeros kept. */
export function generateCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function hashCode(emailKey: string, code: string): string {
  return hmac(`reset-code:${emailKey}`, code);
}

/** Constant-time comparison of two hex hashes of the same length. */
export function hashesEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}
