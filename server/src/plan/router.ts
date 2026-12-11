import { and, desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import type { AiProvider } from '../ai/index.js';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { createConfiguredAiProvider } from '../config/ai-provider.js';
import { db } from '../db/client.js';
import { exercisePlan } from '../db/schema/plan.js';
import { planDates } from '../domain/clinical/index.js';
import { AppError } from '../errors/app-error.js';
import { createRateLimiter } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';
import { planIdParams } from './contract.js';
import { createPlan } from './create.js';
import { loadPlanDetail } from './detail.js';

export interface PlanRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
  /** The AI behind the plan request; chosen by `AI_PROVIDER` when not given (İP-28). */
  ai?: AiProvider;
  /** The AI time limit in milliseconds (K-6: 30 seconds); a parameter so a test need not wait. */
  aiTimeoutMs?: number;
  /** Plan requests one user may make per window (K-27). */
  requestLimit?: number;
  /** Test seam, see `CreatePlanDeps.beforeCommit`. */
  beforeCommit?: () => Promise<void>;
}

// DECISION: the K-27 plan-request limit — chose 10 requests per signed-in user in 15 minutes over a per-IP count (a SUS
// test group shares one network) because KAPSAM gives no number for plan requests; K-9 already allows one open plan, and
// each request may cost an AI call, so failures count too.
const REQUEST_WINDOW_MS = 15 * 60 * 1000;
const REQUEST_LIMIT = 10;

/**
 * Routes of the "plan" area, mounted at /api/plans (docs/api/plan.md). Only the role `user` has plans (K-2); a plan of
 * another user and an unknown plan id answer the same ERR_FORBIDDEN. No request body field is ever read: the user comes
 * from the session, the survey and the status from the server (K-2, K-6).
 */
export function createPlanRouter(deps: PlanRouterDeps): Router {
  const router = Router();
  const ai = deps.ai ?? createConfiguredAiProvider();

  router.post(
    '/',
    requireAuth,
    requireRole('user'),
    createRateLimiter({ windowMs: REQUEST_WINDOW_MS, limit: deps.requestLimit ?? REQUEST_LIMIT,
      keyGenerator: (req) => `user:${req.authUser!.id}`,
    }),
    async (req, res) => {
      const result = await createPlan(req.authUser!.id, {
        now: deps.now,
        ai,
        ...(deps.aiTimeoutMs !== undefined ? { aiTimeoutMs: deps.aiTimeoutMs } : {}),
        ...(deps.beforeCommit !== undefined ? { beforeCommit: deps.beforeCommit } : {}),
      });
      res.status(result.outcome === 'created' ? 201 : 200).json(result);
    },
  );

  router.get('/pending', requireAuth, requireRole('user'), async (req, res) => {
    const [plan] = await db
      .select()
      .from(exercisePlan)
      .where(and(eq(exercisePlan.userId, req.authUser!.id), eq(exercisePlan.status, 'pending_approval')))
      .orderBy(desc(exercisePlan.id))
      .limit(1);
    res.json({ plan: plan ? await loadPlanDetail(plan, deps.now()) : null });
  });

  router.post('/:planId/approve', requireAuth, requireRole('user'), validate({ params: planIdParams }), async (req, res) => {
    const planId = Number(req.params['planId']);
    const now = deps.now();
    const dates = planDates(now); // K-10: day 1 = the approval date (Istanbul), end = day 28
    const plan = await decide(req.authUser!.id, planId, {
      status: 'active',
      startDate: dates.startDate,
      endDate: dates.endDate,
    });
    res.json({ plan });
  });

  router.post('/:planId/reject', requireAuth, requireRole('user'), validate({ params: planIdParams }), async (req, res) => {
    const plan = await decide(req.authUser!.id, Number(req.params['planId']), {
      status: 'terminated',
      startDate: null,
      endDate: null,
    });
    res.json({ plan });
  });

  return router;
}

interface Decision {
  status: 'active' | 'terminated';
  startDate: string | null;
  endDate: string | null;
}

/** K-11: only `pending_approval` can be approved or rejected. The row is locked so two tabs cannot both decide. */
async function decide(userId: number, planId: number, decision: Decision) {
  return db.transaction(async (tx) => {
    const [plan] = await tx.select().from(exercisePlan).where(eq(exercisePlan.id, planId)).for('update');
    // Another user's plan and an unknown id answer the same, so ids cannot be probed (K-2)
    if (!plan || plan.userId !== userId) throw new AppError('ERR_FORBIDDEN');
    if (plan.status !== 'pending_approval') throw new AppError('ERR_INVALID_STATE');
    await tx.update(exercisePlan).set(decision).where(eq(exercisePlan.id, planId));
    return { id: planId, ...decision };
  });
}
