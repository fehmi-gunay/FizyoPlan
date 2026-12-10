import { Router, type RequestHandler } from 'express';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { validate } from '../middleware/validate.js';
import { decisionBody, listQuery, planIdParams, type DecisionBody, type ListQuery } from './contract.js';
import { listPlans, readPlanForReview, saveDecision } from './review.js';

export interface PanelReviewRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

const planIdOf = (params: unknown) => (params as { planId: number }).planId;

/**
 * Routes of the "panel-review" area, mounted at /api/panel/plans (İP-17a, docs/api/panel-review.md). Experts and admins
 * read the anonymised plans; only an expert decides (K-19, K-2). The user id and role come from the session, never from
 * the body; a decision never changes the plan.
 */
export function createPanelReviewRouter(deps: PanelReviewRouterDeps): Router {
  const router = Router();
  const staff: RequestHandler[] = [requireAuth, requireRole('expert', 'admin')];
  const expertOnly: RequestHandler[] = [requireAuth, requireRole('expert')];

  router.get('/', ...staff, validate({ query: listQuery }), async (req, res) => {
    res.json(await listPlans(req.query as unknown as ListQuery));
  });

  router.get('/:planId', ...staff, validate({ params: planIdParams }), async (req, res) => {
    // An admin has no decision of their own, so `mine` is always false for them
    const callerId = req.authUser!.role === 'expert' ? req.authUser!.id : null;
    res.json(await readPlanForReview(planIdOf(req.params), callerId));
  });

  router.put('/:planId/decision', ...expertOnly, validate({ params: planIdParams, body: decisionBody }), async (req, res) => {
    const decisions = await saveDecision(planIdOf(req.params), req.authUser!.id, req.body as DecisionBody, deps.now());
    res.json({ decisions });
  });

  return router;
}
