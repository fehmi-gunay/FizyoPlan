// How the JSON columns of `ClinicalRule` are read (KAPSAM § 4.1, K-18). The shapes below are the contract between the
// clinical core and the seed data / expert forms of the later packages.
//
//   red_flag         condition: { symptom: string }               constraint: {}
//   threshold        condition: {}                                constraint: { painThreshold: number, difficultyThreshold: number }
//   intensity_limit  condition: { region?, condition?, activityLevel? }
//                    constraint: { setsMin?, setsMax?, repsMin?, repsMax?, durationMin?, durationMax? }
//
// Matching rule for every list key (red flags, chronic conditions, contraindications, regions, activity levels): both
// sides are compared after Unicode NFC, trimming and lower-casing (normalize.ts). "Groin_Numbness " equals
// "groin_numbness".
// Thresholds: θa and θz are whole numbers 0-10; anything else makes the rule malformed. If several threshold rules
// share the highest version, the stricter (smaller) value of each θ is used.
//
// Versions: a rule `version` must be a finite whole number >= 1, otherwise the rule list is unreadable (K-8 fails,
// K-13 suspends, K-14 fails).
//
// A rule that does not match its shape is "malformed": callers treat it as unreadable and fail on the safe side.
import { normalizeKey } from './normalize.js';
import {
  ACTIVITY_LEVELS,
  PAIN_REGIONS,
  type ActivityLevel,
  type ClinicalRule,
  type PainRegion,
} from './types.js';

/** True when every rule has a version that is a finite whole number >= 1. */
export function hasValidVersions(rules: readonly ClinicalRule[]): boolean {
  return rules.every((rule) => Number.isInteger(rule.version) && rule.version >= 1);
}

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
  constraint: Partial<Record<(typeof LIMIT_KEYS)[number], number>>;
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
    if (typeof region !== 'string' || !(PAIN_REGIONS as readonly string[]).includes(normalizeKey(region))) return null;
    parsedCondition.region = normalizeKey(region) as PainRegion;
  }
  const chronic = condition['condition'];
  if (chronic !== undefined) {
    if (typeof chronic !== 'string' || normalizeKey(chronic).length === 0) return null;
    parsedCondition.condition = chronic;
  }
  const activityLevel = condition['activityLevel'];
  if (activityLevel !== undefined) {
    if (typeof activityLevel !== 'string' || !(ACTIVITY_LEVELS as readonly string[]).includes(normalizeKey(activityLevel))) {
      return null;
    }
    parsedCondition.activityLevel = normalizeKey(activityLevel) as ActivityLevel;
  }

  const parsedConstraint: IntensityLimitRule['constraint'] = {};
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

function isScoreThreshold(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 10;
}

/**
 * θa and θz from the `threshold` rule(s) with the highest version, or null when there is none or one of them is
 * malformed (θ not a whole number 0-10).
 * DECISION: if the newest rule is malformed we do not fall back to an older version (it may be the unsafe one); if
 * several rules share the highest version, the stricter (smaller) value of each θ wins.
 */
export function readThresholds(rules: readonly ClinicalRule[] | null | undefined): Thresholds | null {
  const thresholdRules = (rules ?? []).filter((rule) => rule.type === 'threshold');
  if (thresholdRules.length === 0 || !hasValidVersions(thresholdRules)) return null;
  const highest = Math.max(...thresholdRules.map((rule) => rule.version));
  let painThreshold = Infinity;
  let difficultyThreshold = Infinity;
  for (const rule of thresholdRules) {
    if (rule.version !== highest) continue;
    if (!isRecord(rule.constraint)) return null;
    const { painThreshold: a, difficultyThreshold: z } = rule.constraint;
    if (!isScoreThreshold(a) || !isScoreThreshold(z)) return null;
    painThreshold = Math.min(painThreshold, a);
    difficultyThreshold = Math.min(difficultyThreshold, z);
  }
  if (!Number.isFinite(painThreshold) || !Number.isFinite(difficultyThreshold)) return null;
  return { painThreshold, difficultyThreshold };
}
