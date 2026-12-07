import { rateLimit } from 'express-rate-limit';
import { AppError } from '../errors/app-error.js';

export interface RateLimiterOptions {
  /** Length of the counting window in milliseconds. */
  windowMs: number;
  /** Requests one client (by IP address) may make per window. */
  limit: number;
}

/**
 * A rate limiter for one route or group of routes: more than `limit` requests per `windowMs` from one client get
 * 429 `{ "code": "ERR_RATE_LIMITED" }` through the error handler. Counts live in memory (one server, no Redis;
 * CLAUDE.md "Stack"), and each call has its own counter. KAPSAM § 4.3 K-27.
 *
 * Not applied anywhere yet: sign-in and the others get it in their own packages (İP-07a …).
 */
export function createRateLimiter({ windowMs, limit }: RateLimiterOptions) {
  return rateLimit({
    windowMs,
    limit,
    // Sends `Retry-After` and the standard RateLimit headers
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError('ERR_RATE_LIMITED'));
    },
  });
}
