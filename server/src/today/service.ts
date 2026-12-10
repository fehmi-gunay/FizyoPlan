import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/client.js';
import { exercisePlan, OPEN_PLAN_STATUSES } from '../db/schema/plan.js';
import { healthSurvey } from '../db/schema/survey.js';
import { checkCompletion, istanbulDate } from '../domain/clinical/index.js';
import { AppError } from '../errors/app-error.js';
import { loadPlanDetail } from '../plan/detail.js';
import { readDoneMarks, readPlanExercisesForCompletion, readSuspension } from '../exercise-day/marks.js';
import { buildActive, buildSuspendedWeek, buildSummary } from './build.js';
import type { GetTodayResponse } from './contract.js';

type PlanRow = typeof exercisePlan.$inferSelect;

const planRef = (plan: PlanRow) => ({ id: plan.id, status: plan.status, startDate: plan.startDate, endDate: plan.endDate });

/** TODO(İP-36a): true while the SUS status is `offered` (K-21). SusResponse does not exist yet: never offered. */
function readSusOffer(): Promise<boolean> {
  return Promise.resolve(false);
}

/** K-15: an `active` plan whose end date has passed becomes `completed` (checked whenever the plan is opened). */
async function closeIfOver(plan: PlanRow, now: Date): Promise<PlanRow> {
  if (plan.status !== 'active' || !plan.endDate) return plan;
  // K-15: every unlocked exercise done, or the end date passed (locked ones do not count, K-17)
  const result = checkCompletion({ status: 'active', planExercises: await readPlanExercisesForCompletion(plan.id), endDate: plan.endDate, now });
  if (result.kind !== 'completed') return plan;
  await db
    .update(exercisePlan)
    .set({ status: 'completed' })
    .where(and(eq(exercisePlan.id, plan.id), eq(exercisePlan.status, 'active')));
  return { ...plan, status: 'completed' };
}

/** GET /api/today for one user: the state (K-9: the open plan decides) and what TD-1 draws for it. Own data only (K-2). */
export async function resolveToday(userId: number, now: Date): Promise<GetTodayResponse> {
  try {
    return await resolve(userId, now);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('ERR_DB_CONNECTION'); // never the original message: it may carry health data (K-26)
  }
}

async function resolve(userId: number, now: Date): Promise<GetTodayResponse> {
  const today = istanbulDate(now);
  const susOffer = await readSusOffer();
  const base = { date: today, susOffer };

  const [open] = await db
    .select()
    .from(exercisePlan)
    .where(and(eq(exercisePlan.userId, userId), inArray(exercisePlan.status, [...OPEN_PLAN_STATUSES])))
    .orderBy(desc(exercisePlan.id))
    .limit(1);

  if (!open) {
    const [latest] = await db
      .select()
      .from(exercisePlan)
      .where(eq(exercisePlan.userId, userId))
      .orderBy(desc(exercisePlan.id))
      .limit(1);
    if (latest?.status === 'completed') return completedView(latest, now, base);
    const [survey] = await db.select({ id: healthSurvey.id }).from(healthSurvey).where(eq(healthSurvey.userId, userId)).limit(1);
    return { state: survey ? 'no_plan' : 'no_survey', ...base };
  }

  const plan = await closeIfOver(open, now);
  switch (plan.status) {
    case 'completed':
      return completedView(plan, now, base);
    case 'pending_approval':
      return { state: 'pending_approval', ...base, plan: planRef(plan) };
    case 'under_review':
      return { state: 'under_review', ...base, plan: planRef(plan) };
    case 'active': {
      const detail = await loadPlanDetail(plan, now);
      const view = buildActive(detail, await readDoneMarks(plan.id), today);
      // An active plan always has a start date and today inside it (an earlier day than day 1 cannot exist, K-10)
      if (!view) throw new AppError('ERR_INTERNAL');
      return { ...view, susOffer };
    }
    case 'suspended': {
      const detail = await loadPlanDetail(plan, now);
      const marks = await readDoneMarks(plan.id);
      const flat = detail.weeks.flatMap((week) => week.days.flatMap((day) => day.exercises));
      // The suspension comes from the progress record that suspended the plan (K-13)
      const record = await readSuspension(plan.id);
      // DECISION: a suspended plan with no suspending record (data written outside the API) — chose "now, the first
      // exercise of the plan, no reasons" over failing the page because KAPSAM is silent; the safe side is `surveyUpdated: false`.
      const first = flat[0];
      if (!record && !first) throw new AppError('ERR_INTERNAL');
      const suspendedAt = record ? record.recordedAt : now;
      const suspension = record
        ? { suspendedAt: suspendedAt.toISOString(), planExerciseId: record.planExerciseId, exerciseName: record.exerciseName, reasons: record.reasons }
        : { suspendedAt: suspendedAt.toISOString(), planExerciseId: first!.id, exerciseName: first!.name, reasons: [] };
      const [newer] = await db
        .select({ createdAt: healthSurvey.createdAt })
        .from(healthSurvey)
        .where(eq(healthSurvey.userId, userId))
        .orderBy(desc(healthSurvey.createdAt), desc(healthSurvey.id))
        .limit(1);
      return {
        state: 'suspended',
        ...base,
        plan: planRef(plan),
        suspension,
        surveyUpdated: newer !== undefined && newer.createdAt.getTime() > suspendedAt.getTime(), // K-14
        thisWeek: buildSuspendedWeek(detail, marks, today),
      };
    }
    default:
      return { state: 'no_plan', ...base };
  }
}

async function completedView(plan: PlanRow, now: Date, base: { date: string; susOffer: boolean }): Promise<GetTodayResponse> {
  const detail = await loadPlanDetail(plan, now);
  return { state: 'completed', ...base, plan: planRef(plan), summary: buildSummary(detail, await readDoneMarks(plan.id)) };
}
