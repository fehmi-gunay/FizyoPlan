import type { RegionCode } from '../../models/BodyRegion';
import type { Difficulty } from '../../models/Exercise';
import type { ActivityLevel } from '../../models/HealthProfile';
import type { PlanType } from '../../models/Plan';

// Data sent to the suggestion generator: no identity data, only approved exercise IDs and limits.
export interface CandidateExercise {
  id: number;
  regionCodes: RegionCode[];
  difficulty: Difficulty;
  setsMin: number;
  setsMax: number;
  repsMin: number;
  repsMax: number;
  durationMin: number;
  durationMax: number;
}

export interface SuggestionInput {
  planType: PlanType;
  days: number;
  ageRange: string;
  activityLevel: ActivityLevel;
  painRegions: { regionCode: RegionCode; severity: number }[];
  candidates: CandidateExercise[];
}

// The real AI (Stage 8) and the rule-based fallback implement this interface.
// Output is `unknown`; it is treated as untrusted and goes through schema + clinical checks.
export interface AiProvider {
  name: string;
  suggest(input: SuggestionInput): Promise<unknown>;
}
