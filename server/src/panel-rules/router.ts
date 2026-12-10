import { Router, type RequestHandler } from 'express';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { approveRule, createRule, listRules, readRuleDetail, saveRuleVersion } from '../clinical-data/panel-rules.js';
import { db } from '../db/client.js';
import { AppError } from '../errors/app-error.js';
import { validate } from '../middleware/validate.js';
import {
  approveRuleBody,
  createRuleBody,
  detailQuery,
  listQuery,
  ruleKeyParams,
  updateRuleBody,
  type ApproveRuleBody,
  type CreateRuleBody,
  type ListQuery,
  type UpdateRuleBody,
} from './contract.js';

export interface PanelRulesRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

const keyOf = (params: unknown) => (params as { ruleKey: string }).ruleKey;

/**
 * /api/panel/rules (İP-16a, docs/api/panel-rules.md). Experts and admins read and write; approving is expert only
 * (K-16). There is no delete route (K-18). Body fields `approved`, `version`, `role` are dropped by the schemas (K-2).
 */
export function createPanelRulesRouter(deps: PanelRulesRouterDeps): Router {
  const router = Router();
  const staff: RequestHandler[] = [requireAuth, requireRole('expert', 'admin')];
  const expertOnly: RequestHandler[] = [requireAuth, requireRole('expert')];

  router.get('/', ...staff, validate({ query: listQuery }), async (req, res) => {
    res.json(await listRules(db, req.query as unknown as ListQuery));
  });

  router.get('/:ruleKey', ...staff, validate({ params: ruleKeyParams, query: detailQuery }), async (req, res) => {
    const { version } = req.query as unknown as { version?: number };
    const found = await readRuleDetail(db, keyOf(req.params), version);
    if (!found) throw new AppError('ERR_NOT_FOUND');
    res.json(found);
  });

  router.post('/', ...staff, validate({ body: createRuleBody }), async (req, res) => {
    res.status(201).json(await createRule(db, req.body as CreateRuleBody, req.authUser!.id, deps.now()));
  });

  router.put('/:ruleKey', ...staff, validate({ params: ruleKeyParams, body: updateRuleBody }), async (req, res) => {
    const { baseVersion, ...edit } = req.body as UpdateRuleBody;
    res.json(await saveRuleVersion(db, keyOf(req.params), edit, baseVersion, req.authUser!.id, deps.now()));
  });

  router.post('/:ruleKey/approve', ...expertOnly, validate({ params: ruleKeyParams, body: approveRuleBody }), async (req, res) => {
    const { baseVersion } = req.body as ApproveRuleBody;
    res.json(await approveRule(db, keyOf(req.params), baseVersion, req.authUser!.id, deps.now()));
  });

  return router;
}
