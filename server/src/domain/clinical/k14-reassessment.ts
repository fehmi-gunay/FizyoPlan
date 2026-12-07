// KAPSAM § 4.5 K-14: reassessment adjustment. Contract: the plan must be `under_review` when this runs (KAPSAM:
// suspended -> under_review, then K-4 runs on the new survey). The CALLER does suspended -> under_review, this
// function and the saving of its result in ONE transaction; on a `failed` (or `invalid_state`) result the transaction
// is rolled back so the plan stays `suspended`. The AI is not called again.
//   eligible   -> for each plan exercise whose feedback crossed a threshold, the remaining days get the minimum
//                 sets/reps/duration the rules allow; already at the minimum -> removed from the remaining days.
//                 Plan becomes `active`; if no exercise remains it becomes `terminated`.
//   risky / unassessable -> `terminated` and the referral warning (K-4).
import { effectiveLimits } from './limits.js';
import { assessRisk, type RiskResult } from './k4-risk-assessment.js';
import { parseIntensityLimitRules, readThresholds } from './rule-data.js';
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
   * The latest feedback: the rows recorded since the plan was last active before the suspension. The caller passes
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
  | { kind: 'failed'; code: 'ERR_RULE_NOT_FOUND'; reason: 'threshold_rule_not_found' }
  | { kind: 'failed'; code: 'ERR_DB_CONNECTION'; reason: 'rules_unreadable' | 'exercises_unreadable' };

export function reassess(input: ReassessmentInput): ReassessmentResult {
  // § 4.2: K-14 runs on the `under_review` state that `suspended` moved to.
  if (input.planStatus !== 'under_review') return { kind: 'invalid_state', code: 'ERR_INVALID_STATE' };

  const risk = assessRisk(input.survey, input.rules);
  if (risk.kind === 'risky') return { kind: 'terminated', reason: 'risky', risk };
  if (risk.kind === 'unassessable') return { kind: 'terminated', reason: 'unassessable', risk };
  // Eligible implies the survey and the rules exist.
  const survey = input.survey as SurveyValues;
  const rules = input.rules as readonly ClinicalRule[];

  // DECISION: if the thresholds, the rules or the library cannot be read after K-4 passed, the reassessment fails and
  // the plan stays `suspended` (nothing is guessed, nothing is terminated because of a data problem). K-14 is silent.
  const thresholds = readThresholds(rules);
  if (thresholds === null) {
    return { kind: 'failed', code: 'ERR_RULE_NOT_FOUND', reason: 'threshold_rule_not_found' };
  }
  const intensityRules = parseIntensityLimitRules(rules);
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

  // Exercises whose feedback crossed Denklem 2 (pain ≥ θa or difficulty ≥ θz).
  const byPlanExercise = new Map(input.planExercises.map((planExercise) => [planExercise.id, planExercise]));
  const crossedExerciseIds = new Set<number>();
  for (const feedback of input.latestFeedback) {
    const planExercise = byPlanExercise.get(feedback.planExerciseId);
    if (planExercise === undefined) continue;
    if (feedback.pain >= thresholds.painThreshold || feedback.difficulty >= thresholds.difficultyThreshold) {
      crossedExerciseIds.add(planExercise.exerciseId);
    }
  }

  const updated: PlanExercise[] = [];
  const removedIds: number[] = [];
  for (const planExercise of input.planExercises) {
    // DECISION: "the remaining days" = every plan exercise of the crossed exercise that is not done yet, on any day
    // (a missed past day can still be marked until the end date, K-12, so it must not keep the old intensity).
    // Locked exercises (K-17) are not touched.
    if (!crossedExerciseIds.has(planExercise.exerciseId) || planExercise.done || planExercise.locked) continue;

    const matches = library.get(`${planExercise.exerciseId}:${planExercise.exerciseVersion}`) ?? [];
    const exercise = matches[0];
    // Missing or ambiguous (id, version) = unreadable data.
    if (exercise === undefined || matches.length !== 1) {
      return { kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'exercises_unreadable' };
    }
    const limits = effectiveLimits(exercise, survey, intensityRules);
    const noAllowedValue =
      limits.setsMin > limits.setsMax || limits.repsMin > limits.repsMax || limits.durationMin > limits.durationMax;
    const alreadyAtMinimum =
      planExercise.sets <= limits.setsMin &&
      planExercise.reps <= limits.repsMin &&
      planExercise.durationSeconds <= limits.durationMin;
    if (noAllowedValue || alreadyAtMinimum) {
      removedIds.push(planExercise.id);
    } else {
      updated.push({
        ...planExercise,
        sets: limits.setsMin,
        reps: limits.repsMin,
        durationSeconds: limits.durationMin,
      });
    }
  }

  // DECISION: a locked exercise still counts as "remaining" (it stays in the plan and may be unlocked again). A plan
  // whose exercises are all done also ends `terminated` here, as K-14 words it ("if no exercise remains").
  const remaining = input.planExercises.filter(
    (planExercise) => !planExercise.done && !removedIds.includes(planExercise.id),
  );
  if (remaining.length === 0) return { kind: 'terminated', reason: 'no_exercise_left' };

  return { kind: 'active', updated, removedIds };
}
