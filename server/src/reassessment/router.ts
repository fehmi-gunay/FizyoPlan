import { Router } from 'express';

export interface ReassessmentRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "reassessment" area, mounted at /api/reassessment in routes.ts. Empty until its package adds routes. */
export function createReassessmentRouter(deps: ReassessmentRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
