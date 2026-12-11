import type { AiCandidate, AiPlanRequest } from './types.js';

/** The survey values the AI may see. Anything else a caller passes in is not copied (K-6). */
export interface AiSurveyInput {
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: AiPlanRequest['activityLevel'];
  painRegions: readonly string[];
  chronicConditions: readonly string[];
}

/**
 * Builds the request object field by field (never by spreading an input), so a field added to a survey or a
 * candidate row later cannot leak to the AI (KAPSAM § 4.4 K-6, § 8).
 */
export function buildAiRequest(survey: AiSurveyInput, candidates: readonly AiCandidate[]): AiPlanRequest {
  return {
    age: survey.age,
    heightCm: survey.heightCm,
    weightKg: survey.weightKg,
    activityLevel: survey.activityLevel,
    painRegions: [...survey.painRegions],
    chronicConditions: [...survey.chronicConditions],
    candidates: candidates.map((c) => ({
      exerciseId: c.exerciseId,
      measure: c.measure,
      region: c.region,
      difficulty: c.difficulty,
      setsMin: c.setsMin,
      setsMax: c.setsMax,
      // Only the exercise's own range leaves the server (K-6); the other one is null whatever the row holds
      repsMin: c.measure === 'reps' ? c.repsMin : null,
      repsMax: c.measure === 'reps' ? c.repsMax : null,
      durationMin: c.measure === 'duration' ? c.durationMin : null,
      durationMax: c.measure === 'duration' ? c.durationMax : null,
    })),
  };
}

/**
 * One candidate from an exercise version, shared by plan creation and the AI trial script: `measure` and only the
 * range of that measure (K-6, K-8); the other range is null.
 */
export function toAiCandidate(detail: {
  id: number;
  measure: AiCandidate['measure'];
  region: AiCandidate['region'];
  difficulty: AiCandidate['difficulty'];
  setsMin: number;
  setsMax: number;
  repsMin: number | null;
  repsMax: number | null;
  durationMin: number | null;
  durationMax: number | null;
}): AiCandidate {
  const reps = detail.measure === 'reps';
  return {
    exerciseId: detail.id,
    measure: detail.measure,
    region: detail.region,
    difficulty: detail.difficulty,
    setsMin: detail.setsMin,
    setsMax: detail.setsMax,
    repsMin: reps ? detail.repsMin : null,
    repsMax: reps ? detail.repsMax : null,
    durationMin: reps ? null : detail.durationMin,
    durationMax: reps ? null : detail.durationMax,
  };
}
