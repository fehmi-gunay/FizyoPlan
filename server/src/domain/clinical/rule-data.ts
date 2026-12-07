// How the JSON columns of `ClinicalRule` are read (KAPSAM § 4.1, K-18). The shapes below are the contract between the
// clinical core and the seed data / expert forms of the later packages.
//
//   red_flag         condition: { symptom: string }               constraint: {}
//   threshold        condition: {}                                constraint: { painThreshold: number, difficultyThreshold: number }
//   intensity_limit  condition: { region?, condition?, activityLevel? }
//                    constraint: { setsMin?, setsMax?, repsMin?, repsMax?, durationMin?, durationMax? }
//
// A rule that does not match its shape is "malformed": callers treat it as unreadable and fail on the safe side.
import {
  ACTIVITY_LEVELS,
  PAIN_REGIONS,
  type ActivityLevel,
  type ClinicalRule,
  type ExerciseLimits,
  type PainRegion,
} from './types.js';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The symptom a `red_flag` rule names, or null when the rule is malformed. */
export function parseRedFlagRule(rule: ClinicalRule): string | null {
  if (!isRecord(rule.condition)) return null;
  const symptom = rule.condition['symptom'];
  return typeof symptom === 'string' && symptom.length > 0 ? symptom : null;
}

export interface IntensityLimitRule {
  /** Every key that is present must match; an empty condition applies to everyone. */
  condition: { region?: PainRegion; condition?: string; activityLevel?: ActivityLevel };
  /** Only the limits the rule sets; they can only tighten the exercise limits. */
  constraint: Partial<ExerciseLimits>;
}

const LIMIT_KEYS = ['setsMin', 'setsMax', 'repsMin', 'repsMax', 'durationMin', 'durationMax'] as const;
const CONDITION_KEYS = ['region', 'condition', 'activityLevel'];

/** The parsed `intensity_limit` rule, or null when the rule is malformed. */
export function parseIntensityLimitRule(rule: ClinicalRule): IntensityLimitRule | null {
  if (!isRecord(rule.condition) || !isRecord(rule.constraint)) return null;
  const { condition, constraint } = rule;
  if (Object.keys(condition).some((key) => !CONDITION_KEYS.includes(key))) return null;
  if (Object.keys(constraint).some((key) => !(LIMIT_KEYS as readonly string[]).includes(key))) return null;

  const parsedCondition: IntensityLimitRule['condition'] = {};
  const region = condition['region'];
  if (region !== undefined) {
    if (!(PAIN_REGIONS as readonly unknown[]).includes(region)) return null;
    parsedCondition.region = region as PainRegion;
  }
  const chronic = condition['condition'];
  if (chronic !== undefined) {
    if (typeof chronic !== 'string' || chronic.length === 0) return null;
    parsedCondition.condition = chronic;
  }
  const activityLevel = condition['activityLevel'];
  if (activityLevel !== undefined) {
    if (!(ACTIVITY_LEVELS as readonly unknown[]).includes(activityLevel)) return null;
    parsedCondition.activityLevel = activityLevel as ActivityLevel;
  }

  const parsedConstraint: Partial<ExerciseLimits> = {};
  for (const key of LIMIT_KEYS) {
    const value = constraint[key];
    if (value === undefined) continue;
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    parsedConstraint[key] = value;
  }
  return { condition: parsedCondition, constraint: parsedConstraint };
}

/** All `intensity_limit` rules parsed, or null when any of them is malformed. */
export function parseIntensityLimitRules(rules: readonly ClinicalRule[]): IntensityLimitRule[] | null {
  const parsed: IntensityLimitRule[] = [];
  for (const rule of rules) {
    if (rule.type !== 'intensity_limit') continue;
    const one = parseIntensityLimitRule(rule);
    if (one === null) return null;
    parsed.push(one);
  }
  return parsed;
}

export interface Thresholds {
  /** θa: pain at or above this suspends the plan (K-13). */
  painThreshold: number;
  /** θz: difficulty at or above this suspends the plan (K-13). */
  difficultyThreshold: number;
}

/**
 * θa and θz from the `threshold` rule with the highest version, or null when there is none or it is malformed.
 * DECISION: if the newest rule is malformed we do not fall back to an older version (it may be the unsafe one).
 */
export function readThresholds(rules: readonly ClinicalRule[] | null | undefined): Thresholds | null {
  const newest = (rules ?? [])
    .filter((rule) => rule.type === 'threshold')
    .reduce<ClinicalRule | null>((best, rule) => (best === null || rule.version > best.version ? rule : best), null);
  if (newest === null || !isRecord(newest.constraint)) return null;
  const { painThreshold, difficultyThreshold } = newest.constraint;
  if (typeof painThreshold !== 'number' || !Number.isFinite(painThreshold)) return null;
  if (typeof difficultyThreshold !== 'number' || !Number.isFinite(difficultyThreshold)) return null;
  return { painThreshold, difficultyThreshold };
}
