// KAPSAM § 4.4 K-4: risk assessment (RiskDegerlendirme). Runs before any AI call and gives one result.
import { isStringList, normalizeKey } from './normalize.js';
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
    isStringList(survey.painRegions) &&
    survey.painRegions.length >= 1 &&
    survey.painRegions.every((region) => (PAIN_REGIONS as readonly string[]).includes(region)) &&
    isStringList(survey.redFlags) &&
    isStringList(survey.chronicConditions) &&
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

  // DECISION (Fehmi, 2026-12-07): "the risk rules cannot be read" is taken to include an empty red_flag list and a
  // malformed red_flag rule (K-4 does not say). Treating them as "no red flags" would let every user through.
  // Recent surgery or trauma still refer (`risky`) when the rules cannot be read: they need no rule. A red flag needs
  // the rules, so without them and without surgery/trauma the result is unassessable.
  const surgeryOrTrauma: RiskReason[] = [];
  if (survey.recentSurgery) surgeryOrTrauma.push({ type: 'recent_surgery' });
  if (survey.traumaHistory) surgeryOrTrauma.push({ type: 'trauma_history' });
  const rulesUnreadable = (): RiskResult =>
    surgeryOrTrauma.length > 0 ? { kind: 'risky', reasons: surgeryOrTrauma } : RULE_NOT_FOUND;

  const redFlagRules = (rules ?? []).filter((rule) => rule.type === 'red_flag');
  if (redFlagRules.length === 0) return rulesUnreadable();
  const redFlagSymptoms = new Map<string, string>(); // normalised key -> symptom as the rule spells it
  for (const rule of redFlagRules) {
    const symptom = parseRedFlagRule(rule);
    if (symptom === null) return rulesUnreadable();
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
  reasons.push(...surgeryOrTrauma);

  if (reasons.length > 0) return { kind: 'risky', reasons };
  // DECISION (Fehmi, 2026-12-07): a selected red flag that no red_flag rule names is a data problem for the expert,
  // so the result is unassessable (no plan), not eligible. A real risk reason above still wins (the referral).
  if (hasUnlistedFlag) return RULE_NOT_FOUND;
  return { kind: 'eligible' };
}
