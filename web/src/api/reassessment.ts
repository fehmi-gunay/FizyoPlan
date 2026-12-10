import { api } from './client.ts';
import type { PainRegion } from './survey.ts';

// Contract: docs/api/reassessment.md (server İP-24a). Dates are `YYYY-MM-DD` (Europe/Istanbul, K-10), times ISO-8601 UTC.

export type PlanStatus = 'pending_approval' | 'active' | 'suspended' | 'under_review' | 'completed' | 'terminated';

export interface PlanExercise {
  // The plan-exercise row id (the EX-1 address)
  id: number;
  exerciseId: number;
  name: string;
  region: PainRegion;
  difficulty: string;
  mode: 'reps' | 'timed';
  sets: number;
  reps: number;
  durationSeconds: number;
  done: boolean;
  // K-17: "Uzman incelemesinde"
  locked: boolean;
  feedback: { pain: number; difficulty: number } | null;
}

export interface PlanDay {
  // 1-7
  day: number;
  date: string;
  // An empty list is a rest day (K-10)
  exercises: PlanExercise[];
}

export interface PlanWeek {
  week: number;
  days: PlanDay[];
}

// Locked exercises are left out of the counts (K-17)
export interface WeekSummary {
  week: number;
  startDate: string;
  endDate: string;
  doneCount: number;
  totalCount: number;
  percent: number;
}

export interface MyPlan {
  id: number;
  status: PlanStatus;
  createdAt: string;
  // null while the plan is pending approval (the dates of its days are a preview)
  startDate: string | null;
  endDate: string | null;
  weeks: PlanWeek[];
  // Where today is inside the plan (1-4, 1-7); null before the start or after the end, and on a past plan
  currentWeek: number | null;
  currentWeekDay: number | null;
  weekSummaries: WeekSummary[];
  doneCount: number;
  totalCount: number;
  percent: number;
}

export interface PastPlanSummary {
  id: number;
  status: 'completed' | 'terminated';
  startDate: string;
  endDate: string;
  doneCount: number;
  totalCount: number;
  percent: number;
}

export interface MyPlanAnswer {
  hasSurvey: boolean;
  today: string;
  plan: MyPlan | null;
  pastPlans: PastPlanSummary[];
}

export interface PastPlanAnswer {
  plan: MyPlan;
}

export interface OpenPlanInfo {
  id: number;
  status: PlanStatus;
  startDate: string | null;
  endDate: string | null;
}

export interface SuspensionReason {
  measure: 'pain' | 'difficulty';
  value: number;
  threshold: number;
}

export interface SuspensionInfo {
  suspendedAt: string;
  planExerciseId: number;
  exerciseName: string;
  // Empty when the threshold rule could not be read
  reasons: SuspensionReason[];
}

export interface ReassessmentStatus {
  plan: OpenPlanInfo | null;
  suspension: SuspensionInfo | null;
  // Only set when the newest survey was saved after the suspension (K-14)
  surveyUpdatedAt: string | null;
  canReassess: boolean;
}

export type ReassessmentOutcome = 'resumed' | 'terminated_no_exercises' | 'terminated_risky' | 'terminated_unassessable';

export interface DoseValues {
  sets: number;
  reps: number;
  durationSeconds: number;
}

export interface PlanChange {
  planExerciseId: number;
  exerciseName: string;
  // How the dose is shown: sets × reps, or sets × seconds
  mode: 'reps' | 'timed';
  action: 'reduced' | 'removed';
  before: DoseValues;
  // null when the exercise was removed
  after: DoseValues | null;
  remainingDays: number;
}

// The same reasons as the plan request (docs/api/plan.md `riskReason`)
export type RiskReason =
  | { kind: 'red_flag'; key: string; label: string }
  | { kind: 'recent_surgery' }
  | { kind: 'trauma_history' };

export interface ReassessmentResult {
  outcome: ReassessmentOutcome;
  plan: OpenPlanInfo;
  changes: PlanChange[];
  reasons: RiskReason[];
}

export const reassessmentQueryKeys = {
  all: ['reassessment'] as const,
  myPlan: ['reassessment', 'my-plan'] as const,
  pastPlan: (planId: number) => ['reassessment', 'plan', planId] as const,
  status: ['reassessment', 'status'] as const,
};

export function fetchMyPlan(signal?: AbortSignal): Promise<MyPlanAnswer> {
  return api.get<MyPlanAnswer>('/reassessment/my-plan', signal);
}

export function fetchPastPlan(planId: number, signal?: AbortSignal): Promise<PastPlanAnswer> {
  return api.get<PastPlanAnswer>(`/reassessment/plans/${planId}`, signal);
}

export function fetchReassessmentStatus(signal?: AbortSignal): Promise<ReassessmentStatus> {
  return api.get<ReassessmentStatus>('/reassessment/status', signal);
}

// "Yeniden değerlendir": no body, the server takes the plan and the survey from the session user (K-2)
export function startReassessment(): Promise<ReassessmentResult> {
  return api.post<ReassessmentResult>('/reassessment/start');
}
