import type { Difficulty } from '../models/Exercise';

// Clinical rules and thresholds.
// NOTE: ALL VALUES ARE DRAFTS; to be updated with physiotherapist / advisor approval.
export const clinicalConfig = {
  // Equation 2: the plan is suspended if post-exercise pain a ≥ θa or difficulty z ≥ θz
  painThreshold: 7, // θa (0-10)
  difficultyThreshold: 9, // θz (1-10)

  // Risk assessment: anything outside these limits is referred to a specialist
  minAge: 18,
  maxAge: 75,
  referralPainSeverity: 8, // pain ≥ this value in any region
  minBmi: 16,
  maxBmi: 40,

  // Highest allowed difficulty by pain severity (severity ≥ threshold → that difficulty)
  difficultyBySeverity: [
    { minSeverity: 6, maxDifficulty: 'easy' },
    { minSeverity: 3, maxDifficulty: 'medium' },
    { minSeverity: 0, maxDifficulty: 'hard' },
  ] as { minSeverity: number; maxDifficulty: Difficulty }[],
  sedentaryMaxDifficulty: 'medium' as Difficulty,

  // Plan generation
  maxExercisesPerRegion: 2,
  maxItemsPerDay: 6,
  aiTimeoutMs: 10_000,
};

// Red flag codes asked in the survey (no plan is generated if any is checked).
// An unknown code also errs on the safe side and the user is referred.
export const RED_FLAGS = [
  'unexplained_weight_loss', // unexplained weight loss
  'night_pain', // pain that does not ease at night
  'numbness_weakness', // numbness or weakness in arm/leg
  'bladder_bowel_dysfunction', // loss of bladder/bowel control
  'recent_trauma', // recent fall/accident
  'fever', // fever along with pain
  'cancer_history', // history of cancer
  'chest_pain', // chest pain / shortness of breath
] as const;

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard'];
