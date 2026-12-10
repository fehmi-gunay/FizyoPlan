import { eq } from 'drizzle-orm';
import type { Request, RequestHandler } from 'express';
import { db } from '../db/client.js';
import { user, type UserRole } from '../db/schema/user.js';
import { AppError } from '../errors/app-error.js';
import { readSession, SESSION_COOKIE } from './session.js';

/** The user as the API shows it. Never the hash, the session version, the status or the birth date. */
export interface PublicUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  /** An expert's optional title ("Fzt."), null for the others. */
  title: string | null;
  /** True while a temporary password stands (K-24): the web shows AU-5 and every route but three is closed. */
  mustChangePassword: boolean;
}

export function toPublicUser(row: {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  title: string | null;
  mustChangePassword: boolean;
}): PublicUser {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    role: row.role,
    title: row.title,
    mustChangePassword: row.mustChangePassword,
  };
}

declare module 'express-serve-static-core' {
  interface Request {
    /** The signed-in user; set by `requireAuth`. */
    authUser?: PublicUser;
  }
}

/**
 * The user behind a session cookie, or null: no cookie, a bad, expired or foreign token, an unknown user, a token
 * older than the account's session version, or a deactivated account (KAPSAM § 4.3 K-2). Loaded every request.
 */
export async function loadSessionUser(cookie: unknown): Promise<PublicUser | null> {
  const claims = readSession(cookie);
  if (!claims) return null;
  const [row] = await db.select().from(user).where(eq(user.id, claims.userId)).limit(1);
  if (!row || row.status !== 'active' || row.sessionVersion !== claims.sessionVersion) return null;
  return toPublicUser(row);
}

async function sessionUserOf(req: Request): Promise<PublicUser> {
  const found = await loadSessionUser((req.cookies as Record<string, unknown> | undefined)?.[SESSION_COOKIE]);
  if (!found) throw new AppError('ERR_UNAUTHENTICATED');
  return found;
}

/**
 * A valid session and nothing more. Only `GET /auth/me`, `POST /auth/password` and sign-out use it: they must work
 * while a temporary password stands. Every other route uses `requireAuth`.
 */
export const requireSession: RequestHandler = async (req, _res, next) => {
  req.authUser = await sessionUserOf(req);
  next();
};

/** A valid session; while a temporary password stands (K-24) every route answers ERR_PASSWORD_CHANGE_REQUIRED. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const found = await sessionUserOf(req);
  if (found.mustChangePassword) throw new AppError('ERR_PASSWORD_CHANGE_REQUIRED');
  req.authUser = found;
  next();
};

/** After `requireAuth`: only the listed roles pass, the others get ERR_FORBIDDEN. */
export function requireRole(...roles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      next(new AppError('ERR_FORBIDDEN'));
      return;
    }
    next();
  };
}
