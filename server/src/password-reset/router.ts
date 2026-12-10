import { Router } from 'express';

export interface PasswordResetRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "password-reset" area, mounted at /api/password-reset in routes.ts. Empty until its package adds routes. */
export function createPasswordResetRouter(deps: PasswordResetRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
