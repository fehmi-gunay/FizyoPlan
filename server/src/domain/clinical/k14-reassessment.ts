// KAPSAM § 4.5 K-14: reassessment adjustment. Contract: the plan must be `under_review` when this runs (KAPSAM:
// suspended -> under_review, then K-4 runs on the new survey). The CALLER does suspended -> under_review, this
// function and the saving of its result in ONE transaction; on a `failed` (or `invalid_state`) result the transaction
// is rolled back so the plan stays `suspended`. The AI is not called again.
//   eligible   -> for each plan exercise whose feedback crossed a threshold, the remaining days get the minimum
//                 sets/reps/duration the rules allow; already at the minimum -> removed from the remaining days.
//                 Plan becomes `active`; if no exercise remains it becomes `terminated`.
//   risky / unassessable -> `terminated` and the referral warning (K-4).
import { effectiveLimits, ownRange } from './limits.js';
import { assessRisk, type RiskResult } from './k4-risk-assessment.js';
import { hasValidVersions, parseIntensityLimitRules, readThresholds } from './rule-data.js';
import type { ClinicalRule, Exercise, Feedback, PlanExercise, PlanStatus, SurveyValues } from './types.js';

export interface ReassessmentInput {
  planStatus: PlanStatus;
  /** The survey the user updated before pressing "Yeniden değerlendir". */
  survey: SurveyValues | null;
  rules: readonly ClinicalRule[] | null;
  /** The exercise library with every version the plan uses; null when it could not be read. */
  exercises: readonly Exercise[] | null;
  planExercises: readonly PlanExercise[];
  /**
   * The feedback that suspended the plan. Its exercise always counts as crossed, whatever today's threshold is (the
   * expert may have raised it since). null -> the result is `failed` ERR_INVALID_INPUT.
   */
  suspendingFeedback: Feedback | null;
  /**
   * The other latest feedback: rows recorded since the plan was last active before the suspension. The caller passes
   * only those, otherwise an exercise that was already reduced in an earlier reassessment would be removed because of
   * its old feedback.
   */
  latestFeedback: readonly Feedback[];
}

export type ReassessmentResult =
  | {
      kind: 'active';
      /** Plan exercises whose sets / reps / duration changed, with their new values. */
      updated: PlanExercise[];
      /** Plan exercises removed from the plan. */
      removedIds: number[];
    }
  | { kind: 'terminated'; reason: 'risky' | 'unassessable'; risk: RiskResult }
  | { kind: 'terminated'; reason: 'no_exercise_left' }
  | { kind: 'invalid_state'; code: 'ERR_INVALID_STATE' }
  | { kind: 'failed'; code: 'ERR_INVALID_INPUT'; reason: 'suspending_feedback_missing' }
  | { kind: 'failed'; code: 'ERR_RULE_NOT_FOUND'; reason: 'threshold_rule_not_found' | 'risk_rules_not_found' }
  | { kind: 'failed'; code: 'ERR_DB_CONNECTION'; reason: 'rules_unreadable' | 'exercises_unreadable' };

export function reassess(input: ReassessmentInput): ReassessmentResult {
  // § 4.2: K-14 runs on the `under_review` state that `suspended` moved to.
  if (input.planStatus !== 'under_review') return { kind: 'invalid_state', code: 'ERR_INVALID_STATE' };

  const risk = assessRisk(input.survey, input.rules);
  if (risk.kind === 'risky') return { kind: 'terminated', reason: 'risky', risk };
  // DECISION (Fehmi, 2026-12-07): if the K-4 rules cannot be read the reassessment fails and the plan stays
  // `suspended` (the caller rolls back); it is NOT terminated. A missing or invalid survey is still unassessable.
  if (risk.kind === 'unassessable' && risk.reason === 'rule_not_found') {
    return { kind: 'failed', code: 'ERR_RULE_NOT_FOUND', reason: 'risk_rules_not_found' };
  }
  if (risk.kind === 'unassessable') return { kind: 'terminated', reason: 'unassessable', risk };
  // Eligible implies the survey and the rules exist.
  const survey = input.survey as SurveyValues;
  const rules = input.rules as readonly ClinicalRule[];

  // DECISION (Fehmi, 2026-12-07): the suspending feedback must be passed and always counts as crossed (F).
  const byPlanExercise = new Map(input.planExercises.map((planExercise) => [planExercise.id, planExercise]));
  const suspending = input.suspendingFeedback;
  const suspendingPlanExercise = suspending === null ? undefined : byPlanExercise.get(suspending.planExerciseId);
  if (suspendingPlanExercise === undefined) {
    return { kind: 'failed', code: 'ERR_INVALID_INPUT', reason: 'suspending_feedback_missing' };
  }

  // DECISION (Fehmi, 2026-12-07): an unreadable threshold rule makes the reassessment fail; the caller rolls back and
  // the plan stays `suspended` until the expert fixes the data.
  const thresholds = readThresholds(rules);
  if (thresholds === null) {
    return { kind: 'failed', code: 'ERR_RULE_NOT_FOUND', reason: 'threshold_rule_not_found' };
  }

  // If the other rules or the library cannot be read after K-4 passed, the reassessment fails and the plan stays
  // `suspended` (the caller rolls back); nothing is guessed. K-14 is silent.
  const intensityRules = hasValidVersions(rules) ? parseIntensityLimitRules(rules) : null;
  if (intensityRules === null) return { kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'rules_unreadable' };
  if (input.exercises === null) {
    return { kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'exercises_unreadable' };
  }
  // K-16: plans keep the exercise version they were built with, so the library is searched by (id, version).
  const library = new Map<string, Exercise[]>();
  for (const exercise of input.exercises) {
    const key = `${exercise.id}:${exercise.version}`;
    library.set(key, [...(library.get(key) ?? []), exercise]);
  }

  // Exercises whose feedback crossed Denklem 2 (pain ≥ θa or difficulty ≥ θz), plus the suspending one.
  const crossedExerciseIds = new Set<number>([suspendingPlanExercise.exerciseId]);
  for (const feedback of input.latestFeedback) {
    const planExercise = byPlanExercise.get(feedback.planExerciseId);
    if (planExercise === undefined) continue;
    const crossed =
      feedback.pain >= thresholds.painThreshold || feedback.difficulty >= thresholds.difficultyThreshold;
    if (crossed) crossedExerciseIds.add(planExercise.exerciseId);
  }

  const updated: PlanExercise[] = [];
  const removedIds: number[] = [];
  for (const planExercise of input.planExercises) {
    // DECISION: "the remaining days" = every plan exercise of the crossed exercise that is not done yet, on any day
    // (a missed past day can still be marked until the end date, K-12, so it must not keep the old intensity).
    // DECISION (Fehmi, 2026-12-07): a locked exercise (K-17) that crossed is adjusted too, so it comes back safe.
    if (!crossedExerciseIds.has(planExercise.exerciseId) || planExercise.done) continue;

    const matches = library.get(`${planExercise.exerciseId}:${planExercise.exerciseVersion}`) ?? [];
    const exercise = matches[0];
    // Missing or ambiguous (id, version) = unreadable data.
    if (exercise === undefined || matches.length !== 1) {
      return { kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'exercises_unreadable' };
    }
    const limits = effectiveLimits(exercise, survey, intensityRules);
    // Only sets and the exercise's own measure count; the other value is null and stays null.
    const range = ownRange(exercise.measure, limits);
    const current = exercise.measure === 'reps' ? planExercise.reps : planExercise.durationSeconds;
    // An exercise without a range for its own measure, or a plan value that is missing, is bad data: remove it.
    const noAllowedValue = limits.setsMin > limits.setsMax || range === null || range[0] > range[1] || current === null;
    // DECISION (Fehmi, 2026-12-07): "reduce to the minimum" never raises a value: if any value is below the allowed
    // minimum, or all values are already at it, the exercise is removed from the remaining days instead.
    if (noAllowedValue || planExercise.sets < limits.setsMin || current < range[0]) {
      removedIds.push(planExercise.id);
    } else if (planExercise.sets <= limits.setsMin && current <= range[0]) {
      removedIds.push(planExercise.id);
    } else {
      updated.push({
        ...planExercise,
        sets: limits.setsMin,
        reps: exercise.measure === 'reps' ? range[0] : null,
        durationSeconds: exercise.measure === 'duration' ? range[0] : null,
      });
    }
  }

  // DECISION: a locked exercise still counts as "remaining" (it stays in the plan and may be unlocked again).
  // DECISION (Fehmi, 2026-12-07): `terminated` only when removals left nothing to do; if everything is simply done
  // already, the plan stays `active` and K-15 completes it.
  const remaining = input.planExercises.filter(
    (planExercise) => !planExercise.done && !removedIds.includes(planExercise.id),
  );
  if (remaining.length === 0 && removedIds.length > 0) return { kind: 'terminated', reason: 'no_exercise_left' };

  return { kind: 'active', updated, removedIds };
}
