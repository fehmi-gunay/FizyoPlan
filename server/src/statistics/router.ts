import { Router } from 'express';

export interface StatisticsRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "statistics" area, mounted at /api/admin/statistics in routes.ts. Empty until its package adds routes. */
export function createStatisticsRouter(deps: StatisticsRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
