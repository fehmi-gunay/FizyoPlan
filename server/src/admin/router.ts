import { Router } from 'express';

export interface AdminRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "admin" area, mounted at /api/admin in routes.ts. Empty until its package adds routes. */
export function createAdminRouter(deps: AdminRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
