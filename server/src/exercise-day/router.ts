import { Router } from 'express';

export interface ExerciseDayRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/** Routes of the "exercise-day" area, mounted at /api/exercise-day in routes.ts. Empty until its package adds routes. */
export function createExerciseDayRouter(deps: ExerciseDayRouterDeps): Router {
  void deps; // the package that adds routes uses it
  const router = Router();
  return router;
}
