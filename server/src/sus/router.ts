import { Router } from 'express';

export interface SusRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "sus" area, mounted at /api/sus in routes.ts. Empty until its package adds routes. */
export function createSusRouter(deps: SusRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
