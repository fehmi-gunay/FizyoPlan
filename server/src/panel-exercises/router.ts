import { Router } from 'express';

export interface PanelExercisesRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "panel-exercises" area, mounted at /api/panel/exercises in routes.ts. Empty until its package adds routes. */
export function createPanelExercisesRouter(deps: PanelExercisesRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
