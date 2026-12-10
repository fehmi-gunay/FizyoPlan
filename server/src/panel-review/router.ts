import { Router } from 'express';

export interface PanelReviewRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "panel-review" area, mounted at /api/panel/plans in routes.ts. Empty until its package adds routes. */
export function createPanelReviewRouter(deps: PanelReviewRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
