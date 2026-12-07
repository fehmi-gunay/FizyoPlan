// KAPSAM § 4.4 K-4: risk assessment (RiskDegerlendirme). Runs before any AI call and gives one result.
import { normalizeKey } from './normalize.js';
import { parseRedFlagRule } from './rule-data.js';
import {
  ACTIVITY_LEVELS,
  PAIN_REGIONS,
  type ClinicalRule,
  type SurveyValues,
} from './types.js';

export type RiskReason =
  | { type: 'red_flag'; symptom: string }
  | { type: 'recent_surgery' }
  | { type: 'trauma_history' };

export type RiskResult =
  | { kind: 'eligible' }
  | { kind: 'risky'; reasons: RiskReason[] }
  | { kind: 'unassessable'; reason: 'survey_missing' | 'survey_invalid' }
  | { kind: 'unassessable'; reason: 'rule_not_found'; code: 'ERR_RULE_NOT_FOUND' };

function inRange(value: number, min: number, max: number): boolean {
  return Number.isFinite(value) && value >= min && value <= max;
}

// KAPSAM § 6 field limits: age 18-100, height 100-250, weight 30-300, activity level, at least one pain region.
function isSurveyValid(survey: SurveyValues): boolean {
  return (
    inRange(survey.age, 18, 100) &&
    inRange(survey.heightCm, 100, 250) &&
    inRange(survey.weightKg, 30, 300) &&
    (ACTIVITY_LEVELS as readonly string[]).includes(survey.activityLevel) &&
    survey.painRegions.length >= 1 &&
    survey.painRegions.every((region) => (PAIN_REGIONS as readonly string[]).includes(region)) &&
    typeof survey.recentSurgery === 'boolean' &&
    typeof survey.traumaHistory === 'boolean'
  );
}

const RULE_NOT_FOUND = {
  kind: 'unassessable',
  reason: 'rule_not_found',
  code: 'ERR_RULE_NOT_FOUND',
} as const;

export function assessRisk(
  survey: SurveyValues | null | undefined,
  rules: readonly ClinicalRule[] | null | undefined,
): RiskResult {
  if (!survey) return { kind: 'unassessable', reason: 'survey_missing' };
  if (!isSurveyValid(survey)) return { kind: 'unassessable', reason: 'survey_invalid' };

  // DECISION (Fehmi, 2026-12-07): "the risk rules cannot be read" is taken to include an empty red_flag list and a malformed red_flag
  // rule (K-4 does not say). Treating them as "no red flags" would let every user through, so they block the plan.
  const redFlagRules = (rules ?? []).filter((rule) => rule.type === 'red_flag');
  if (redFlagRules.length === 0) return RULE_NOT_FOUND;
  const redFlagSymptoms = new Map<string, string>(); // normalised key -> symptom as the rule spells it
  for (const rule of redFlagRules) {
    const symptom = parseRedFlagRule(rule);
    if (symptom === null) return RULE_NOT_FOUND;
    redFlagSymptoms.set(normalizeKey(symptom), symptom.trim());
  }

  const reasons: RiskReason[] = [];
  const reported = new Set<string>();
  let hasUnlistedFlag = false;
  for (const selected of survey.redFlags) {
    const key = normalizeKey(selected);
    const symptom = redFlagSymptoms.get(key);
    if (symptom === undefined) hasUnlistedFlag = true;
    if (symptom === undefined || reported.has(key)) continue;
    reported.add(key);
    reasons.push({ type: 'red_flag', symptom });
  }
  if (survey.recentSurgery) reasons.push({ type: 'recent_surgery' });
  if (survey.traumaHistory) reasons.push({ type: 'trauma_history' });

  if (reasons.length > 0) return { kind: 'risky', reasons };
  // DECISION (Fehmi, 2026-12-07): a selected red flag that no red_flag rule names is a data problem for the expert,
  // so the result is unassessable (no plan), not eligible. A real risk reason above still wins (the referral).
  if (hasUnlistedFlag) return RULE_NOT_FOUND;
  return { kind: 'eligible' };
}
