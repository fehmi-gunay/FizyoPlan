// KAPSAM § 4.4 K-8: "the limits come from the exercise and any stricter intensity_limit rule". Shared by K-8 and K-14.
import { includesKey, sameKey } from './normalize.js';
import type { IntensityLimitRule } from './rule-data.js';
import type { Exercise, ExerciseLimits, ExerciseMeasure, SurveyValues } from './types.js';

function ruleApplies(rule: IntensityLimitRule, exercise: Exercise, survey: SurveyValues): boolean {
  const { region, condition, activityLevel } = rule.condition;
  if (region !== undefined && !sameKey(region, exercise.region)) return false;
  if (condition !== undefined && !includesKey(survey.chronicConditions, condition)) return false;
  if (activityLevel !== undefined && !sameKey(activityLevel, survey.activityLevel)) return false;
  return true;
}

/**
 * The exercise limits narrowed by every matching intensity_limit rule: a rule can raise a minimum or lower a maximum,
 * never the other way round. A range can end up empty (min > max); then nothing is allowed. A range the exercise does
 * not have (null, the measure it does not use) stays null: a rule never creates it.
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
    if (c.repsMin !== undefined && limits.repsMin !== null) limits.repsMin = Math.max(limits.repsMin, c.repsMin);
    if (c.repsMax !== undefined && limits.repsMax !== null) limits.repsMax = Math.min(limits.repsMax, c.repsMax);
    if (c.durationMin !== undefined && limits.durationMin !== null) {
      limits.durationMin = Math.max(limits.durationMin, c.durationMin);
    }
    if (c.durationMax !== undefined && limits.durationMax !== null) {
      limits.durationMax = Math.min(limits.durationMax, c.durationMax);
    }
  }
  return limits;
}

/** The range of the exercise's own measure: [min, max], or null when the exercise has none (bad data). */
export function ownRange(measure: ExerciseMeasure, limits: ExerciseLimits): [number, number] | null {
  const min = measure === 'reps' ? limits.repsMin : limits.durationMin;
  const max = measure === 'reps' ? limits.repsMax : limits.durationMax;
  return min === null || max === null ? null : [min, max];
}

export function isPositiveWholeNumber(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

/**
 * True when sets and the value of the exercise's own measure (reps or seconds) lie inside the limits (all bounds
 * inclusive). The other measure is not checked (K-8). An exercise without a range for its own measure never passes.
 */
export function withinLimits(measure: ExerciseMeasure, sets: number, value: number, limits: ExerciseLimits): boolean {
  const range = ownRange(measure, limits);
  if (range === null) return false;
  return sets >= limits.setsMin && sets <= limits.setsMax && value >= range[0] && value <= range[1];
}
