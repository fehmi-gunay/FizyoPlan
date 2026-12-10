import { Router, type RequestHandler } from 'express';
import { requireAuth, requireRole } from '../auth/middleware.js';
import {
  approveExercise,
  createExercise,
  listExercises,
  readExerciseDetail,
  readListItems,
  removeExerciseApproval,
  saveExerciseVersion,
} from '../clinical-data/index.js';
import { db } from '../db/client.js';
import { AppError } from '../errors/app-error.js';
import { validate } from '../middleware/validate.js';
import {
  approveExerciseBody,
  detailQuery,
  exerciseBody,
  exerciseIdParams,
  listQuery,
  updateExerciseBody,
  type ApproveExerciseBody,
  type ExerciseBody,
  type ListQuery,
  type UpdateExerciseBody,
} from './contract.js';

export interface PanelExercisesRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

// Handlers are async: Express 5 forwards a rejected promise to the error handler.
const idOf = (params: unknown) => (params as { id: number }).id;

/**
 * /api/panel/exercises (İP-15a, docs/api/panel-exercises.md). Experts and admins read and write; approving and
 * removing approval are expert only (K-16). Body fields `role`, `approved`, `version` are dropped by the schemas (K-2).
 */
export function createPanelExercisesRouter(deps: PanelExercisesRouterDeps): Router {
  const router = Router();
  const staff: RequestHandler[] = [requireAuth, requireRole('expert', 'admin')];
  const expertOnly: RequestHandler[] = [requireAuth, requireRole('expert')];

  router.get('/', ...staff, validate({ query: listQuery }), async (req, res) => {
    res.json(await listExercises(db, req.query as unknown as ListQuery));
  });

  // Declared before /:id
  router.get('/options', ...staff, async (_req, res) => {
    const items = await readListItems(db, 'chronic_condition');
    res.json({ contraindications: items.map(({ key, label }) => ({ key, label })) });
  });

  router.get('/:id', ...staff, validate({ params: exerciseIdParams, query: detailQuery }), async (req, res) => {
    const { version } = req.query as unknown as { version?: number };
    const found = await readExerciseDetail(db, idOf(req.params), version);
    if (!found) throw new AppError('ERR_NOT_FOUND');
    res.json(found);
  });

  router.post('/', ...staff, validate({ body: exerciseBody }), async (req, res) => {
    const created = await createExercise(db, req.body as ExerciseBody, req.authUser!.id, deps.now());
    res.status(201).json(created);
  });

  router.put('/:id', ...staff, validate({ params: exerciseIdParams, body: updateExerciseBody }), async (req, res) => {
    const { baseVersion, ...input } = req.body as UpdateExerciseBody;
    res.json(await saveExerciseVersion(db, idOf(req.params), input, baseVersion, req.authUser!.id, deps.now()));
  });

  router.post('/:id/approve', ...expertOnly, validate({ params: exerciseIdParams, body: approveExerciseBody }), async (req, res) => {
    const { baseVersion } = req.body as ApproveExerciseBody;
    res.json(await approveExercise(db, idOf(req.params), baseVersion, req.authUser!.id, deps.now()));
  });

  router.post('/:id/remove-approval', ...expertOnly, validate({ params: exerciseIdParams }), async (req, res) => {
    res.json(await removeExerciseApproval(db, idOf(req.params)));
  });

  return router;
}
