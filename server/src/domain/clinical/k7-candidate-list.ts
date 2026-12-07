// KAPSAM § 4.4 K-7: candidate list. The AI may choose only from this list.
import { includesKey, overlapsKeys } from './normalize.js';
import type { Exercise, SurveyValues } from './types.js';

/**
 * The three exercise-level conditions shared by K-7 and Denklem 1 (K-8): approved(e), region(e) in regions(k) and
 * K(e) and H(k) disjoint. A locked exercise (K-17) arrives as approved = false.
 */
export function isCandidate(exercise: Exercise, survey: SurveyValues): boolean {
  if (!exercise.approved) return false;
  if (!includesKey(survey.painRegions, exercise.region)) return false;
  return !overlapsKeys(exercise.contraindications, survey.chronicConditions);
}

export function buildCandidateList(exercises: readonly Exercise[], survey: SurveyValues): Exercise[] {
  return exercises.filter((exercise) => isCandidate(exercise, survey));
}
