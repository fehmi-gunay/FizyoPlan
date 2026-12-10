import { Router } from 'express';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { validate } from '../middleware/validate.js';
import { getMyPlanQuery, getPastPlanParams, getReassessmentStatusQuery, startReassessmentBody } from './contract.js';
import { getMyPlan, getPastPlan, getStatus, startReassessment } from './service.js';

export interface ReassessmentRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
  /** Test seam, see `StartDeps.beforeCommit`. */
  beforeCommit?: () => Promise<void>;
}

/**
 * Routes of the "reassessment" area, mounted at /api/reassessment (docs/api/reassessment.md). Only the role `user` has
 * plans (K-2); the user comes from the session and no body field is read: the plan and the survey are the user's own.
 */
export function createReassessmentRouter(deps: ReassessmentRouterDeps): Router {
  const router = Router();

  router.get('/my-plan', requireAuth, requireRole('user'), validate({ query: getMyPlanQuery }), async (req, res) => {
    res.json(await getMyPlan(req.authUser!.id, deps.now()));
  });

  router.get('/plans/:planId', requireAuth, requireRole('user'), validate({ params: getPastPlanParams }), async (req, res) => {
    const { planId } = req.params as unknown as { planId: number };
    res.json(await getPastPlan(req.authUser!.id, planId, deps.now()));
  });

  router.get('/status', requireAuth, requireRole('user'), validate({ query: getReassessmentStatusQuery }), async (req, res) => {
    res.json(await getStatus(req.authUser!.id, deps.now()));
  });

  router.post('/start', requireAuth, requireRole('user'), validate({ body: startReassessmentBody }), async (req, res) => {
    res.json(await startReassessment(req.authUser!.id, { now: deps.now, ...(deps.beforeCommit ? { beforeCommit: deps.beforeCommit } : {}) }));
  });

  return router;
}
