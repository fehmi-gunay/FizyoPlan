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
      region: c.region,
      difficulty: c.difficulty,
      setsMin: c.setsMin,
      setsMax: c.setsMax,
      repsMin: c.repsMin,
      repsMax: c.repsMax,
      durationMin: c.durationMin,
      durationMax: c.durationMax,
    })),
  };
}
