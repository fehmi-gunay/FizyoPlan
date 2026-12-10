import { Router } from 'express';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { validate } from '../middleware/validate.js';
import { getSusStatusQuery, snoozeSusBody, submitSusBody, type SubmitSusBody } from './contract.js';
import { readSusStatus, snoozeSus, submitSus } from './service.js';
import { AppError } from '../errors/app-error.js';

export interface SusRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

/**
 * Routes of the "sus" area, mounted at /api/sus (İP-36a, docs/api/sus.md). The user comes from the session and no
 * body field names a user or a score (K-2); only the role `user` takes the survey. No answer carries the score (K-21).
 */
export function createSusRouter(deps: SusRouterDeps): Router {
  const router = Router();

  router.get('/status', requireAuth, requireRole('user'), validate({ query: getSusStatusQuery }), async (req, res) => {
    try {
      res.json(await readSusStatus(req.authUser!.id, deps.now()));
    } catch (error) {
      throw error instanceof AppError ? error : new AppError('ERR_DB_CONNECTION');
    }
  });

  router.post('/answers', requireAuth, requireRole('user'), validate({ body: submitSusBody }), async (req, res) => {
    res.status(201).json(await submitSus(req.authUser!.id, req.body as SubmitSusBody, deps.now()));
  });

  router.post('/snooze', requireAuth, requireRole('user'), validate({ body: snoozeSusBody }), async (req, res) => {
    res.json(await snoozeSus(req.authUser!.id, deps.now()));
  });

  return router;
}
