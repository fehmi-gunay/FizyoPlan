// KAPSAM § 4.5 K-15: a plan becomes `completed` when every unlocked plan exercise is done, or when its end date has
// passed (missed items stay "not done"). Locked exercises (K-17) do not count. The caller runs this daily and when the
// plan is opened, and passes "now" in.
import { isValidDate, istanbulDate } from './k10-plan-dates.js';
import type { PlanExercise, PlanStatus } from './types.js';

export interface CompletionInput {
  status: PlanStatus;
  planExercises: readonly PlanExercise[];
  /** Day 28 of the plan, `YYYY-MM-DD` in Istanbul time (`planDates().endDate`). */
  endDate: string;
  now: Date;
}

export type CompletionResult =
  | { kind: 'completed'; reason: 'all_done' | 'end_date_passed' }
  | { kind: 'not_completed' }
  | { kind: 'invalid_input'; code: 'ERR_INVALID_INPUT' }
  | { kind: 'invalid_state'; code: 'ERR_INVALID_STATE' };

export function checkCompletion(input: CompletionInput): CompletionResult {
  // § 4.2: only an `active` plan becomes `completed`.
  if (input.status !== 'active') return { kind: 'invalid_state', code: 'ERR_INVALID_STATE' };

  // An end date that is not a real `YYYY-MM-DD` day, or an invalid "now", must never complete a plan.
  if (!isValidDate(input.endDate) || Number.isNaN(input.now.getTime())) {
    return { kind: 'invalid_input', code: 'ERR_INVALID_INPUT' };
  }

  const unlocked = input.planExercises.filter((planExercise) => !planExercise.locked);
  // DECISION: with no unlocked exercise at all, "all done" does not count (an empty set is vacuously done). The plan
  // then completes only at its end date, so a plan whose exercises are all under review is not closed early.
  if (unlocked.length > 0 && unlocked.every((planExercise) => planExercise.done)) {
    return { kind: 'completed', reason: 'all_done' };
  }

  // The end date is the last day of the plan: it has passed once Istanbul's calendar date is later than it.
  if (istanbulDate(input.now) > input.endDate) return { kind: 'completed', reason: 'end_date_passed' };

  return { kind: 'not_completed' };
}
