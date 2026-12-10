import { Router } from 'express';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { readStatistics } from './service.js';

export interface StatisticsRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/**
 * Routes of the "statistics" area, mounted at /api/admin/statistics (İP-36a, docs/api/statistics.md). Admin only
 * (K-2); the answer holds totals only (K-19, K-21).
 */
export function createStatisticsRouter(deps: StatisticsRouterDeps): Router {
  const router = Router();

  router.get('/', requireAuth, requireRole('admin'), async (_req, res) => {
    res.json(await readStatistics(deps.now()));
  });

  return router;
}
