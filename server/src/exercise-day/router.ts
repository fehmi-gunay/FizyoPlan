import { Router } from 'express';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { validate } from '../middleware/validate.js';
import { completeExerciseBody, exerciseDayParams, type CompleteExerciseBody } from './contract.js';
import { completeExercise, getExerciseDay } from './service.js';

export interface ExerciseDayRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/**
 * Routes of the "exercise-day" area, mounted at /api/exercise-day (docs/api/exercise-day.md). Only the role `user` has
 * plans (K-2); the user comes from the session. The body is parsed by the schema, so `userId`, `done`, `planId` and any
 * other key are dropped (K-2). The note is health data and is never logged (K-26).
 */
export function createExerciseDayRouter(deps: ExerciseDayRouterDeps): Router {
  const router = Router();

  router.get('/:planExerciseId', requireAuth, requireRole('user'), validate({ params: exerciseDayParams }), async (req, res) => {
    const { planExerciseId } = req.params as unknown as { planExerciseId: number };
    res.json(await getExerciseDay(req.authUser!.id, planExerciseId, deps.now()));
  });

  router.post(
    '/:planExerciseId/complete',
    requireAuth,
    requireRole('user'),
    validate({ params: exerciseDayParams, body: completeExerciseBody }),
    async (req, res) => {
      const { planExerciseId } = req.params as unknown as { planExerciseId: number };
      res.status(201).json(await completeExercise(req.authUser!.id, planExerciseId, req.body as CompleteExerciseBody, deps.now()));
    },
  );

  return router;
}
