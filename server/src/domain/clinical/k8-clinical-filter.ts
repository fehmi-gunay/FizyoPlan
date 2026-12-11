// KAPSAM § 4.4 K-8: clinical filter (KlinikDogrulama, Denklem 1 of the 2209-A form).
// A suggestion e for user k enters the plan only if approved(e), region(e) in regions(k), K(e) and H(k) are disjoint,
// and sets and the value of the exercise's own measure (reps r or duration d) lie inside the limits of the exercise narrowed by any stricter intensity_limit rule.
import { effectiveLimits, isPositiveWholeNumber, withinLimits } from './limits.js';
import { isCandidate } from './k7-candidate-list.js';
import { isStringList } from './normalize.js';
import { hasValidVersions, parseIntensityLimitRules } from './rule-data.js';
import type { ClinicalRule, Exercise, Suggestion, SurveyValues } from './types.js';

export interface FilterInput {
  suggestions: readonly Suggestion[];
  /** The exercise library; null when it could not be read. */
  exercises: readonly Exercise[] | null;
  survey: SurveyValues;
  /** All clinical rules; null when they could not be read. */
  rules: readonly ClinicalRule[] | null;
}

export type FilterResult =
  | {
      kind: 'ok';
      accepted: Suggestion[];
      /** Failing suggestions are dropped, counted and not shown (K-8). */
      droppedCount: number;
      /** The plan stores the rule version (K-8): the highest version among the rules read. */
      ruleVersion: number;
    }
  | { kind: 'failed'; code: 'ERR_PLAN_NOT_CREATED'; reason: 'none_remaining' }
  | { kind: 'failed'; code: 'ERR_INVALID_INPUT'; reason: 'survey_invalid' }
  | { kind: 'failed'; code: 'ERR_DB_CONNECTION'; reason: 'rules_unreadable' | 'exercises_unreadable' };

export function filterSuggestions(input: FilterInput): FilterResult {
  const { suggestions, exercises, survey, rules } = input;

  // Survey lists that are not lists of strings are bad input: fail instead of throwing.
  if (!isStringList(survey.painRegions) || !isStringList(survey.chronicConditions)) {
    return { kind: 'failed', code: 'ERR_INVALID_INPUT', reason: 'survey_invalid' };
  }

  // DECISION: an empty rule list counts as "cannot be read" (K-8 only says "cannot be read"). Without any rule the
  // rule version of the plan would be undefined, and an empty table is more likely a broken seed than a choice.
  if (rules === null || rules.length === 0) {
    return { kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'rules_unreadable' };
  }
  const intensityRules = hasValidVersions(rules) ? parseIntensityLimitRules(rules) : null;
  if (intensityRules === null) {
    return { kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'rules_unreadable' };
  }
  if (exercises === null) {
    return { kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'exercises_unreadable' };
  }

  const byId = new Map<number, Exercise[]>();
  for (const exercise of exercises) byId.set(exercise.id, [...(byId.get(exercise.id) ?? []), exercise]);
  const taken = new Set<string>();
  const accepted: Suggestion[] = [];
  for (const suggestion of suggestions) {
    const matches = byId.get(suggestion.exerciseId) ?? [];
    // The library holds the current version of each exercise (a new unapproved version has approved = false); the
    // same id twice is ambiguous data, so the check fails instead of guessing which version applies.
    if (matches.length > 1) return { kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'exercises_unreadable' };
    const exercise = matches[0];
    if (exercise === undefined || !isCandidate(exercise, survey)) continue;
    // DECISION: a slot outside week 1-4 / day 1-7 is dropped here too (K-6 checks the schema, K-8 does not say), so
    // nothing outside the 28-day plan can be saved.
    if (!Number.isInteger(suggestion.week) || suggestion.week < 1 || suggestion.week > 4) continue;
    if (!Number.isInteger(suggestion.day) || suggestion.day < 1 || suggestion.day > 7) continue;
    // § 6: sets and the value of the exercise's own measure are positive whole numbers within the K-8 limits.
    // DECISION: the value of the measure the exercise does not use is ignored and stored as null (not a rejection) —
    // chose ignore over reject because the AI may fill both fields and the unused one carries no meaning; KAPSAM silent.
    const value = exercise.measure === 'reps' ? suggestion.reps : suggestion.durationSeconds;
    if (value === null || !isPositiveWholeNumber(value) || !isPositiveWholeNumber(suggestion.sets)) continue;
    const limits = effectiveLimits(exercise, survey, intensityRules);
    if (!withinLimits(exercise.measure, suggestion.sets, value, limits)) continue;
    // DECISION: the same (exercise, week, day) suggested more than once keeps only the first; the rest are dropped.
    // Otherwise three copies would give three times the maximum sets on one day. K-8 does not say; this is the safe side.
    const slot = `${suggestion.exerciseId}:${suggestion.week}:${suggestion.day}`;
    if (taken.has(slot)) continue;
    taken.add(slot);
    accepted.push({
      ...suggestion,
      reps: exercise.measure === 'reps' ? value : null,
      durationSeconds: exercise.measure === 'duration' ? value : null,
    });
  }

  if (accepted.length === 0) {
    return { kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' };
  }
  return {
    kind: 'ok',
    accepted,
    droppedCount: suggestions.length - accepted.length,
    ruleVersion: Math.max(...rules.map((rule) => rule.version)),
  };
}
