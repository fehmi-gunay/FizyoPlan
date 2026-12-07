// How the JSON columns of `ClinicalRule` are read (KAPSAM § 4.1, K-18). The shapes below are the contract between the
// clinical core and the seed data / expert forms of the later packages.
//
//   red_flag         condition: { symptom: string }               constraint: {}
//   threshold        condition: {}                                constraint: { painThreshold: number, difficultyThreshold: number }
//   intensity_limit  condition: { region?, condition?, activityLevel? }
//                    constraint: { setsMin?, setsMax?, repsMin?, repsMax?, durationMin?, durationMax? }
//
// A rule that does not match its shape is "malformed": callers treat it as unreadable and fail on the safe side.
import type { ClinicalRule } from './types.js';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The symptom a `red_flag` rule names, or null when the rule is malformed. */
export function parseRedFlagRule(rule: ClinicalRule): string | null {
  if (!isRecord(rule.condition)) return null;
  const symptom = rule.condition['symptom'];
  return typeof symptom === 'string' && symptom.length > 0 ? symptom : null;
}
