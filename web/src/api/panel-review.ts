import { api } from './client.ts';

// docs/api/panel-review.md (server contract: server/src/panel-review/contract.ts). K-19: a plan is named by its user
// code only; no name, email or birth date exists in these shapes.
export type PlanStatus = 'pending_approval' | 'active' | 'suspended' | 'under_review' | 'completed' | 'terminated';
export type PlanRegion = 'lower_back' | 'neck' | 'shoulder' | 'knee';
export type ActivityLevel = 'low' | 'medium' | 'high';
export type DecisionValue = 'suitable' | 'not_suitable';
export type ReviewFilter = 'all' | 'unreviewed' | 'not_suitable' | 'suitable';
export type PlanSort = 'createdAt' | 'userCode';
export type SortOrder = 'asc' | 'desc';

export const PLAN_STATUSES: readonly PlanStatus[] = [
  'pending_approval',
  'active',
  'suspended',
  'under_review',
  'completed',
  'terminated',
];
export const PLAN_REGIONS: readonly PlanRegion[] = ['lower_back', 'neck', 'shoulder', 'knee'];
export const REVIEW_FILTERS: readonly ReviewFilter[] = ['all', 'unreviewed', 'not_suitable', 'suitable'];
// KAPSAM § 6: a decision note has at most 500 characters
export const NOTE_MAX = 500;

export interface Progress {
  done: number;
  total: number;
  percent: number;
}

export interface PlanListQuery {
  q: string;
  region: PlanRegion | '';
  status: PlanStatus | '';
  review: ReviewFilter;
  sort: PlanSort;
  order: SortOrder;
  page: number;
  pageSize: number;
}

export interface PlanListItem {
  planId: number;
  userCode: string;
  regions: PlanRegion[];
  status: PlanStatus;
  createdAt: string;
  progress: Progress | null;
  latestDecision: { decision: DecisionValue; decidedAt: string } | null;
}

export interface PlanList {
  items: PlanListItem[];
  page: number;
  pageSize: number;
  total: number;
  // Every plan, ignoring the filters
  summary: { total: number; unreviewed: number; notSuitable: number };
}

export interface PlanItem {
  planExerciseId: number;
  exercise: { id: number; name: string; version: number };
  sets: number;
  reps: number;
  durationSeconds: number;
  locked: boolean;
  done: boolean;
  markedAt: string | null;
  pain: number | null;
  difficulty: number | null;
  note: string | null;
}

export interface PlanDay {
  day: number;
  // null until the user approved the plan
  date: string | null;
  items: PlanItem[];
}

export interface PlanWeek {
  week: number;
  days: PlanDay[];
}

export interface DecisionEntry {
  decision: DecisionValue;
  note: string | null;
  decidedAt: string;
  expert: { displayName: string };
  mine: boolean;
}

export interface ListEntry {
  key: string;
  label: string;
}

export interface PlanReview {
  planId: number;
  userCode: string;
  status: PlanStatus;
  regions: PlanRegion[];
  createdAt: string;
  startDate: string | null;
  endDate: string | null;
  progress: Progress | null;
  lastMarkedAt: string | null;
  suspension: {
    day: string;
    exerciseName: string;
    pain: number;
    difficulty: number;
    painThreshold: number;
    difficultyThreshold: number;
  } | null;
  weeks: PlanWeek[];
  survey: {
    savedAt: string;
    age: number;
    heightCm: number;
    weightKg: number;
    activityLevel: ActivityLevel;
    painRegions: PlanRegion[];
    chronicConditions: ListEntry[];
    redFlags: ListEntry[];
    recentSurgery: boolean;
    traumaHistory: boolean;
  };
  decisions: DecisionEntry[];
}

export interface DecisionInput {
  decision: DecisionValue;
  // Empty = no note
  note: string;
}

export const panelReviewQueryKeys = {
  all: ['panel-review'] as const,
  list: (query: PlanListQuery) => ['panel-review', 'list', query] as const,
  plan: (planId: number) => ['panel-review', 'plan', planId] as const,
};

export function fetchPlans(query: PlanListQuery, signal?: AbortSignal): Promise<PlanList> {
  const params = new URLSearchParams();
  if (query.q !== '') params.set('q', query.q);
  if (query.region !== '') params.set('region', query.region);
  if (query.status !== '') params.set('status', query.status);
  params.set('review', query.review);
  params.set('sort', query.sort);
  params.set('order', query.order);
  params.set('page', String(query.page));
  params.set('pageSize', String(query.pageSize));
  return api.get<PlanList>(`/panel/plans?${params.toString()}`, signal);
}

export function fetchPlanReview(planId: number, signal?: AbortSignal): Promise<PlanReview> {
  return api.get<PlanReview>(`/panel/plans/${planId}`, signal);
}

export async function saveDecision(planId: number, input: DecisionInput): Promise<DecisionEntry[]> {
  const answer = await api.put<{ decisions: DecisionEntry[] }>(`/panel/plans/${planId}/decision`, {
    decision: input.decision,
    note: input.note.trim() === '' ? undefined : input.note.trim(),
  });
  return answer.decisions;
}
