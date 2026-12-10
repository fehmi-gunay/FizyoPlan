import { Router } from 'express';

export interface PlanRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "plan" area, mounted at /api/plans in routes.ts. Empty until its package adds routes. */
export function createPlanRouter(deps: PlanRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
