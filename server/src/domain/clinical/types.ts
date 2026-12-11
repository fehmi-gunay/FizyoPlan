// Input and result types of the clinical core (İP-08). Plain objects only: no Drizzle, Express or config imports.
// The data package (İP-09) maps its database rows to these shapes. KAPSAM § 4.1 lists the matching objects.

export const PAIN_REGIONS = ['lower_back', 'neck', 'shoulder', 'knee'] as const;
export type PainRegion = (typeof PAIN_REGIONS)[number];

export const ACTIVITY_LEVELS = ['low', 'medium', 'high'] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

// KAPSAM § 4.2: ExercisePlan.status
export type PlanStatus =
  | 'pending_approval'
  | 'active'
  | 'suspended'
  | 'under_review'
  | 'completed'
  | 'terminated';

// KAPSAM § 4.1 HealthSurvey, only the values the rules read. `age` is filled in from the birth date (K-3).
export interface SurveyValues {
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  painRegions: readonly PainRegion[];
  chronicConditions: readonly string[];
  redFlags: readonly string[];
  recentSurgery: boolean;
  traumaHistory: boolean;
}

export const EXERCISE_MEASURES = ['reps', 'duration'] as const;
/** KAPSAM § 6: an exercise is measured in reps or in duration, never both. */
export type ExerciseMeasure = (typeof EXERCISE_MEASURES)[number];

// KAPSAM § 4.1 Exercise: the set / rep / duration limits (duration in seconds). The range of the measure the exercise
// does not use is null (K-8): a reps exercise has no duration range and the other way round.
export interface ExerciseLimits {
  setsMin: number;
  setsMax: number;
  repsMin: number | null;
  repsMax: number | null;
  durationMin: number | null;
  durationMax: number | null;
}

// Every edit raises `version` (K-16). A new, unapproved version arrives with approved = false, so it never enters a
// new plan (K-7, K-8); plans keep the version they were built with (`PlanExercise.exerciseVersion`).
export interface Exercise extends ExerciseLimits {
  id: number;
  measure: ExerciseMeasure;
  approved: boolean;
  region: PainRegion;
  contraindications: readonly string[];
  version: number;
}

// KAPSAM § 4.1 ClinicalRule. `condition` and `constraint` are the JSON columns; their shapes are in rule-data.ts.
export type ClinicalRuleType = 'red_flag' | 'threshold' | 'intensity_limit';

export interface ClinicalRule {
  id: number;
  type: ClinicalRuleType;
  version: number;
  condition: unknown;
  constraint: unknown;
}

// KAPSAM § 4.1 Suggestion: what the AI returns (K-6), never saved before the clinical filter.
export interface Suggestion {
  exerciseId: number;
  week: number;
  day: number;
  sets: number;
  /** The value of a reps exercise; null for a timed one. */
  reps: number | null;
  /** Seconds, the value of a timed exercise; null for a reps exercise. */
  durationSeconds: number | null;
}

// KAPSAM § 4.1 PlanExercise. `done` comes from the progress record; `locked` is true while the exercise has lost its
// approval (K-17), the data package sets it from `Exercise.approved`.
export interface PlanExercise {
  id: number;
  exerciseId: number;
  /** The exercise version the plan was built with (K-16). */
  exerciseVersion: number;
  week: number;
  day: number;
  sets: number;
  reps: number | null;
  durationSeconds: number | null;
  done: boolean;
  locked: boolean;
}

// KAPSAM § 4.1 Feedback
export interface Feedback {
  planExerciseId: number;
  pain: number;
  difficulty: number;
}

// Error codes the API package maps (KAPSAM § 4.4, § 4.5).
export type ClinicalErrorCode =
  | 'ERR_RULE_NOT_FOUND'
  | 'ERR_DB_CONNECTION'
  | 'ERR_PLAN_NOT_CREATED'
  | 'ERR_INVALID_STATE'
  | 'ERR_INVALID_INPUT';
