import { Router } from 'express';

export interface TodayRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "today" area, mounted at /api/today in routes.ts. Empty until its package adds routes. */
export function createTodayRouter(deps: TodayRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
