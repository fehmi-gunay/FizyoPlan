import { Router } from 'express';

export interface ProfileRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "profile" area, mounted at /api/profile in routes.ts. Empty until its package adds routes. */
export function createProfileRouter(deps: ProfileRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
