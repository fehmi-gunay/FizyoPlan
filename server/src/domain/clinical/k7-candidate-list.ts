// KAPSAM § 4.4 K-7: candidate list. The AI may choose only from this list.
import type { Exercise, SurveyValues } from './types.js';

/**
 * The three exercise-level conditions shared by K-7 and Denklem 1 (K-8): approved(e), region(e) in regions(k) and
 * K(e) and H(k) disjoint. A locked exercise (K-17) arrives as approved = false.
 */
export function isCandidate(exercise: Exercise, survey: SurveyValues): boolean {
  if (!exercise.approved) return false;
  if (!survey.painRegions.includes(exercise.region)) return false;
  return !exercise.contraindications.some((condition) => survey.chronicConditions.includes(condition));
}

export function buildCandidateList(exercises: readonly Exercise[], survey: SurveyValues): Exercise[] {
  return exercises.filter((exercise) => isCandidate(exercise, survey));
}
