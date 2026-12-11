// Sample data for the clinical tests. The values are fixtures only: the real lists and thresholds are data (K-18).
import type {
  ClinicalRule,
  Exercise,
  PlanExercise,
  SurveyValues,
  Suggestion,
} from '../../src/domain/clinical/types.js';

export function makeSurvey(overrides: Partial<SurveyValues> = {}): SurveyValues {
  return {
    age: 35,
    heightCm: 175,
    weightKg: 70,
    activityLevel: 'medium',
    painRegions: ['lower_back'],
    chronicConditions: [],
    redFlags: [],
    recentSurgery: false,
    traumaHistory: false,
    ...overrides,
  };
}

export function makeExercise(overrides: Partial<Exercise> = {}): Exercise {
  return {
    id: 1,
    measure: 'reps',
    approved: true,
    region: 'lower_back',
    contraindications: [],
    version: 1,
    setsMin: 1,
    setsMax: 3,
    repsMin: 5,
    repsMax: 15,
    durationMin: null,
    durationMax: null,
    ...overrides,
  };
}

export function redFlagRule(symptom: string, version = 1, id = 1): ClinicalRule {
  return { id, type: 'red_flag', version, condition: { symptom }, constraint: {} };
}

export function thresholdRule(painThreshold = 7, difficultyThreshold = 9, version = 1, id = 100): ClinicalRule {
  return { id, type: 'threshold', version, condition: {}, constraint: { painThreshold, difficultyThreshold } };
}

export function intensityRule(
  condition: Record<string, unknown>,
  constraint: Record<string, unknown>,
  version = 1,
  id = 200,
): ClinicalRule {
  return { id, type: 'intensity_limit', version, condition, constraint };
}

export function makeSuggestion(overrides: Partial<Suggestion> = {}): Suggestion {
  return { exerciseId: 1, week: 1, day: 1, sets: 2, reps: 10, durationSeconds: null, ...overrides };
}

export function makePlanExercise(overrides: Partial<PlanExercise> = {}): PlanExercise {
  return {
    id: 1,
    exerciseId: 1,
    exerciseVersion: 1,
    week: 1,
    day: 1,
    sets: 2,
    reps: 10,
    durationSeconds: null,
    done: false,
    locked: false,
    ...overrides,
  };
}
