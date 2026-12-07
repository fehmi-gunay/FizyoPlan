// KAPSAM § 4.4 K-8: "the limits come from the exercise and any stricter intensity_limit rule". Shared by K-8 and K-14.
import { includesKey, sameKey } from './normalize.js';
import type { IntensityLimitRule } from './rule-data.js';
import type { Exercise, ExerciseLimits, SurveyValues } from './types.js';

function ruleApplies(rule: IntensityLimitRule, exercise: Exercise, survey: SurveyValues): boolean {
  const { region, condition, activityLevel } = rule.condition;
  if (region !== undefined && !sameKey(region, exercise.region)) return false;
  if (condition !== undefined && !includesKey(survey.chronicConditions, condition)) return false;
  if (activityLevel !== undefined && !sameKey(activityLevel, survey.activityLevel)) return false;
  return true;
}

/**
 * The exercise limits narrowed by every matching intensity_limit rule: a rule can raise a minimum or lower a maximum,
 * never the other way round. A range can end up empty (min > max); then nothing is allowed.
 */
export function effectiveLimits(
  exercise: Exercise,
  survey: SurveyValues,
  intensityRules: readonly IntensityLimitRule[],
): ExerciseLimits {
  const limits: ExerciseLimits = {
    setsMin: exercise.setsMin,
    setsMax: exercise.setsMax,
    repsMin: exercise.repsMin,
    repsMax: exercise.repsMax,
    durationMin: exercise.durationMin,
    durationMax: exercise.durationMax,
  };
  for (const rule of intensityRules) {
    if (!ruleApplies(rule, exercise, survey)) continue;
    const c = rule.constraint;
    if (c.setsMin !== undefined) limits.setsMin = Math.max(limits.setsMin, c.setsMin);
    if (c.setsMax !== undefined) limits.setsMax = Math.min(limits.setsMax, c.setsMax);
    if (c.repsMin !== undefined) limits.repsMin = Math.max(limits.repsMin, c.repsMin);
    if (c.repsMax !== undefined) limits.repsMax = Math.min(limits.repsMax, c.repsMax);
    if (c.durationMin !== undefined) limits.durationMin = Math.max(limits.durationMin, c.durationMin);
    if (c.durationMax !== undefined) limits.durationMax = Math.min(limits.durationMax, c.durationMax);
  }
  return limits;
}

export function isPositiveWholeNumber(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

/** True when sets, reps and duration lie inside the limits (all bounds inclusive). */
export function withinLimits(sets: number, reps: number, durationSeconds: number, limits: ExerciseLimits): boolean {
  return (
    sets >= limits.setsMin &&
    sets <= limits.setsMax &&
    reps >= limits.repsMin &&
    reps <= limits.repsMax &&
    durationSeconds >= limits.durationMin &&
    durationSeconds <= limits.durationMax
  );
}
