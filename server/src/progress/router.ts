import { Router } from 'express';

export interface ProgressRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "progress" area, mounted at /api/progress in routes.ts. Empty until its package adds routes. */
export function createProgressRouter(deps: ProgressRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
