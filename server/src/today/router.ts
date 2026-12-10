import { Router } from 'express';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { resolveToday } from './service.js';

export interface TodayRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/**
 * Routes of the "today" area, mounted at /api/today (docs/api/today.md). Only the role `user` has a plan (K-2); the user
 * comes from the session, nothing is read from the request.
 */
export function createTodayRouter(deps: TodayRouterDeps): Router {
  const router = Router();
  router.get('/', requireAuth, requireRole('user'), async (req, res) => {
    res.json(await resolveToday(req.authUser!.id, deps.now()));
  });
  return router;
}
