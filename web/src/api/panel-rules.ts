import { api } from './client.ts';

// Contract: docs/api/panel-rules.md (server İP-16a). KAPSAM § 4.6 K-16, K-18, § 6 rule limits.

export type RuleType = 'red_flag' | 'threshold' | 'intensity_limit';
// Section order of the list: the server sends the three types in this order
export const RULE_TYPES: readonly RuleType[] = ['red_flag', 'threshold', 'intensity_limit'];

export type ApprovalFilter = 'all' | 'pending' | 'approved';

export interface RuleListItem {
  ruleKey: string;
  description: string;
  approved: boolean;
  version: number;
  inForceVersion: number;
  // True while no version is approved: the draft is the one in force ("1 (taslak)")
  inForceIsDraft: boolean;
  updatedAt: string;
}

export interface RuleSection {
  type: RuleType;
  count: number;
  items: RuleListItem[];
}

export interface ListOption {
  key: string;
  label: string;
}

export interface ReadOnlyList {
  approved: boolean;
  items: ListOption[];
}

export interface RuleList {
  // Counts the whole set, ignoring the filters
  summary: { total: number; pending: number };
  sections: RuleSection[];
  lists: { chronicConditions: ReadOnlyList; redFlags: ReadOnlyList };
}

export interface RuleListQuery {
  q: string;
  approval: ApprovalFilter;
}

export type AppliesToKind = 'chronic_condition' | 'region' | 'activity_level';
export const APPLIES_TO_KINDS: readonly AppliesToKind[] = ['chronic_condition', 'region', 'activity_level'];
export const RULE_REGIONS = ['lower_back', 'neck', 'shoulder', 'knee'] as const;
export const RULE_ACTIVITY_LEVELS = ['low', 'medium', 'high'] as const;

export interface ThresholdValues {
  painThreshold: number;
  difficultyThreshold: number;
}

export interface RedFlagValues {
  symptom: ListOption;
}

export interface IntensityLimitValues {
  // `label` is null for a region and an activity level: the web names them itself
  appliesTo: { kind: AppliesToKind; key: string; label: string | null };
  limits: { maxSets: number | null; maxReps: number | null; maxDurationSeconds: number | null };
}

interface Person {
  displayName: string;
}

interface InForce<Values> {
  version: number;
  isDraft: boolean;
  description: string;
  approvedBy: Person | null;
  approvedAt: string | null;
  values: Values;
}

interface RuleBase<Type extends RuleType, Values> {
  ruleKey: string;
  type: Type;
  description: string;
  version: number;
  approved: boolean;
  approvedBy: Person | null;
  approvedAt: string | null;
  savedBy: Person;
  savedAt: string;
  values: Values;
  inForce: InForce<Values>;
}

export type Rule =
  | RuleBase<'threshold', ThresholdValues>
  | RuleBase<'red_flag', RedFlagValues>
  | RuleBase<'intensity_limit', IntensityLimitValues>;

export interface IntensityLimitInput {
  description: string;
  appliesTo: { kind: AppliesToKind; key: string };
  // A limit that is left out stays unset
  limits: { maxSets?: number; maxReps?: number; maxDurationSeconds?: number };
}

export type RuleSaveInput =
  | ({ type: 'intensity_limit' } & IntensityLimitInput)
  | { type: 'threshold'; description: string; painThreshold: number; difficultyThreshold: number }
  | { type: 'red_flag'; description: string; symptom: string };

export const ruleQueryKeys = {
  all: ['panel-rules'] as const,
  list: (query: RuleListQuery) => ['panel-rules', 'list', query] as const,
  detail: (ruleKey: string, version?: number) => ['panel-rules', 'detail', ruleKey, version ?? 'newest'] as const,
  // The version the edit form starts from: kept apart so a visit to the detail page never feeds it an old copy
  form: (ruleKey: string) => ['panel-rules', 'form', ruleKey] as const,
  // Every cached version of one rule (after a save or an approval they are all stale)
  rule: (ruleKey: string) => ['panel-rules', 'detail', ruleKey] as const,
};

// The unfiltered list: the form reads the chronic-condition list (and the symptom list) from its `lists`
export const UNFILTERED_RULES: RuleListQuery = { q: '', approval: 'all' };

function enc(ruleKey: string): string {
  return encodeURIComponent(ruleKey);
}

export function fetchRuleList(query: RuleListQuery, signal?: AbortSignal): Promise<RuleList> {
  const params = new URLSearchParams();
  if (query.q !== '') params.set('q', query.q);
  if (query.approval !== 'all') params.set('approval', query.approval);
  const search = params.toString();
  return api.get<RuleList>(`/panel/rules${search === '' ? '' : `?${search}`}`, signal);
}

// `version` reads that version instead of the newest ("sürümü yeni sekmede aç")
export function fetchRule(ruleKey: string, version?: number, signal?: AbortSignal): Promise<Rule> {
  const search = version === undefined ? '' : `?version=${version}`;
  return api.get<Rule>(`/panel/rules/${enc(ruleKey)}${search}`, signal);
}

export function createRule(input: IntensityLimitInput & { type: 'intensity_limit' }): Promise<Rule> {
  return api.post<Rule>('/panel/rules', input);
}

export function saveRule(ruleKey: string, input: RuleSaveInput, baseVersion: number): Promise<Rule> {
  return api.put<Rule>(`/panel/rules/${enc(ruleKey)}`, { ...input, baseVersion });
}

export function approveRule(ruleKey: string, baseVersion: number): Promise<Rule> {
  return api.post<Rule>(`/panel/rules/${enc(ruleKey)}/approve`, { baseVersion });
}
