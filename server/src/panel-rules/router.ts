import { Router } from 'express';

export interface PanelRulesRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "panel-rules" area, mounted at /api/panel/rules in routes.ts. Empty until its package adds routes. */
export function createPanelRulesRouter(deps: PanelRulesRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
