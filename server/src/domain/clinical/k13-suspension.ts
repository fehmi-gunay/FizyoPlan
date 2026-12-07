// KAPSAM § 4.5 K-13: suspension (Denklem 2 of the 2209-A form): suspend if pain ≥ θa or difficulty ≥ θz.
// θa and θz come from the `threshold` rule (K-18); the draft values 7 and 9 live in the seed data, not here.
import { readThresholds } from './rule-data.js';
import type { ClinicalRule, PlanStatus } from './types.js';

export interface SuspensionInput {
  planStatus: PlanStatus;
  /** Reported pain, whole number 0-10 (a_k). */
  pain: number;
  /** Reported difficulty, whole number 0-10 (z_k). */
  difficulty: number;
  rules: readonly ClinicalRule[] | null;
}

export type SuspensionResult =
  | { kind: 'continue' }
  | { kind: 'suspend'; triggers: Array<'pain' | 'difficulty'>; reason?: 'threshold_unreadable' }
  | { kind: 'invalid_state'; code: 'ERR_INVALID_STATE' }
  | { kind: 'invalid_input'; code: 'ERR_INVALID_INPUT' };

function isScore(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 10;
}

export function evaluateSuspension(input: SuspensionInput): SuspensionResult {
  // § 4.2: only an `active` plan can become `suspended`.
  if (input.planStatus !== 'active') return { kind: 'invalid_state', code: 'ERR_INVALID_STATE' };
  if (!isScore(input.pain) || !isScore(input.difficulty)) return { kind: 'invalid_input', code: 'ERR_INVALID_INPUT' };

  // DECISION (Fehmi, 2026-12-07): with no readable threshold rule the plan is suspended and the feedback is saved.
  const thresholds = readThresholds(input.rules);
  if (thresholds === null) return { kind: 'suspend', triggers: [], reason: 'threshold_unreadable' };

  const triggers: Array<'pain' | 'difficulty'> = [];
  if (input.pain >= thresholds.painThreshold) triggers.push('pain');
  if (input.difficulty >= thresholds.difficultyThreshold) triggers.push('difficulty');
  return triggers.length > 0 ? { kind: 'suspend', triggers } : { kind: 'continue' };
}
