import type { CookieOptions, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// KAPSAM § 4.3 K-2: a session lasts 7 days. The token lives in an httpOnly, Secure, SameSite=Strict cookie that is
// only sent to /api (CLAUDE.md "Decisions"), never in localStorage.

export const SESSION_COOKIE = 'fp_session';
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  path: '/api',
};

/** What the token carries: the user id and the session version the user had when it was issued. */
export interface SessionClaims {
  userId: number;
  sessionVersion: number;
}

export function signSession({ userId, sessionVersion }: SessionClaims): string {
  return jwt.sign({ sub: String(userId), sv: sessionVersion }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: SESSION_SECONDS,
  });
}

/** The claims of a valid, unexpired token signed by us; null for anything else. */
export function readSession(token: unknown): SessionClaims | null {
  if (typeof token !== 'string' || token.length === 0) return null;
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof payload === 'string') return null;
    const userId = Number(payload.sub);
    const sessionVersion = payload.sv as unknown;
    if (!Number.isSafeInteger(userId) || typeof sessionVersion !== 'number' || !Number.isSafeInteger(sessionVersion)) {
      return null;
    }
    return { userId, sessionVersion };
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, claims: SessionClaims): void {
  res.cookie(SESSION_COOKIE, signSession(claims), { ...cookieOptions, maxAge: SESSION_SECONDS * 1000 });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}
