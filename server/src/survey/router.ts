import { Router } from 'express';

export interface SurveyRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "survey" area, mounted at /api in routes.ts. Empty until its package adds routes. */
export function createSurveyRouter(deps: SurveyRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
