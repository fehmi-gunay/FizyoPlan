import { and, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { exercisePlan } from '../db/schema/plan.js';
import { checkCompletion } from '../domain/clinical/index.js';
import { readPlanExercisesForCompletion } from '../exercise-day/marks.js';

type PlanRow = typeof exercisePlan.$inferSelect;

/**
 * K-15: an `active` plan becomes `completed` when every unlocked exercise is done or its end date has passed (locked ones
 * do not count, K-17). There is no scheduler (one server, no job runner): the check runs whenever a plan is opened (today
 * page, reassessment, progress). Returns the plan as it is after the check.
 */
export async function closePlanIfOver(plan: PlanRow, now: Date): Promise<PlanRow> {
  if (plan.status !== 'active' || !plan.endDate) return plan;
  const result = checkCompletion({
    status: 'active',
    planExercises: await readPlanExercisesForCompletion(plan.id),
    endDate: plan.endDate,
    now,
  });
  if (result.kind !== 'completed') return plan;
  await db
    .update(exercisePlan)
    .set({ status: 'completed' })
    .where(and(eq(exercisePlan.id, plan.id), eq(exercisePlan.status, 'active')));
  return { ...plan, status: 'completed' };
}
