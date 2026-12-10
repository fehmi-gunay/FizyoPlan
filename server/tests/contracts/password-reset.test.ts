import { describe, expect, it } from 'vitest';
import {
  confirmResetBody,
  confirmResetResponse,
  examples,
  newPassword,
  requestResetBody,
  requestResetResponse,
} from '../../src/password-reset/contract.js';

// docs/api/password-reset.md, K-23 and K-1: a six-digit code, the new-password rule, a normalised email.

const email = 'ayse.yilmaz@ornek.com';

describe('password-reset contract', () => {
  it('parses every example with its schema', () => {
    expect(requestResetBody.safeParse(examples.requestResetBody).success).toBe(true);
    expect(requestResetResponse.safeParse(examples.requestReset).success).toBe(true);
    expect(confirmResetResponse.safeParse(examples.confirmReset).success).toBe(true);
  });

  it('trims and lower-cases the email, and rejects a bad one', () => {
    expect(requestResetBody.parse({ email: '  Ayse.Yilmaz@Ornek.com ' })).toEqual({ email });
    expect(requestResetBody.safeParse({ email: 'ayse.yilmaz@ornek' }).success).toBe(false);
    expect(requestResetBody.safeParse({ email: '' }).success).toBe(false);
    expect(requestResetBody.safeParse({}).success).toBe(false);
  });

  it('accepts only a six-digit code', () => {
    const code = confirmResetBody.shape.code;
    expect(code.safeParse('482951').success).toBe(true);
    expect(code.safeParse('48295').success).toBe(false);
    expect(code.safeParse('4829511').success).toBe(false);
    expect(code.safeParse('48295a').success).toBe(false);
    expect(code.safeParse(482951).success).toBe(false);
  });

  it('applies the new-password rule: 8 characters, a letter, a digit, at most 72 bytes', () => {
    expect(newPassword.safeParse('Abcdefg1').success).toBe(true);
    expect(newPassword.safeParse('Abcdef1').success).toBe(false);
    expect(newPassword.safeParse('abcdefgh').success).toBe(false);
    expect(newPassword.safeParse('12345678').success).toBe(false);
    expect(newPassword.safeParse('a1'.repeat(37)).success).toBe(false);
  });

  it('does not accept a confirm request without its fields', () => {
    expect(confirmResetBody.safeParse({ email }).success).toBe(false);
    expect(confirmResetBody.safeParse({ email, code: '482951' }).success).toBe(false);
  });
});
