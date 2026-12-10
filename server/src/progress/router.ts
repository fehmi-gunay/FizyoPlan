import { Router } from 'express';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { resolveProgress } from './service.js';

export interface ProgressRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/**
 * Routes of the "progress" area, mounted at /api/progress (docs/api/progress.md). Only the role `user` has a plan (K-2);
 * the user comes from the session, nothing is read from the request.
 */
export function createProgressRouter(deps: ProgressRouterDeps): Router {
  const router = Router();
  router.get('/', requireAuth, requireRole('user'), async (req, res) => {
    res.json(await resolveProgress(req.authUser!.id, deps.now()));
  });
  return router;
}
