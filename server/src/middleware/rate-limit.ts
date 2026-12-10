import { rateLimit } from 'express-rate-limit';
import type { Request } from 'express';
import { AppError } from '../errors/app-error.js';

export interface RateLimiterOptions {
  /** Length of the counting window in milliseconds. */
  windowMs: number;
  /** Requests one client (by IP address) may make per window. */
  limit: number;
  /** When true, a request answered with a status below 400 is not counted (only failures use up the limit). */
  skipSuccessfulRequests?: boolean;
  /** Who is counted; the default is the client IP address. A route behind sign-in may count per user instead. */
  keyGenerator?: (req: Request) => string;
}

/**
 * A rate limiter for one route or group of routes: more than `limit` requests per `windowMs` from one client get
 * 429 `{ "code": "ERR_RATE_LIMITED" }` through the error handler. Counts live in memory (one server, no Redis;
 * CLAUDE.md "Stack"), and each call has its own counter. KAPSAM § 4.3 K-27.
 */
export function createRateLimiter({ windowMs, limit, skipSuccessfulRequests = false, keyGenerator }: RateLimiterOptions) {
  return rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    ...(keyGenerator ? { keyGenerator } : {}),
    // Sends `Retry-After` and the standard RateLimit headers
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError('ERR_RATE_LIMITED'));
    },
  });
}
