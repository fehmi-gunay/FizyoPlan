import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client.ts';
import type { PlanStatus } from './today.ts';

// Client of docs/api/plan.md (server İP-11a): request a plan (PL-1), the plan waiting for a decision (PL-4),
// approve and reject (K-11). Plan shapes mirror `plan/contract.ts` on the server.
export type PlanRegion = 'lower_back' | 'neck' | 'shoulder' | 'knee';
export type ExerciseMode = 'reps' | 'timed';

export interface PlanDayExercise {
  id: number;
  exerciseId: number;
  name: string;
  region: PlanRegion;
  difficulty: 'easy' | 'medium' | 'hard';
  mode: ExerciseMode;
  sets: number;
  reps: number | null;
  durationSeconds: number | null;
  done: boolean;
  locked: boolean;
  feedback: { pain: number; difficulty: number } | null;
}

export interface PlanDay {
  // 1-7 inside the week
  day: number;
  // YYYY-MM-DD (Europe/Istanbul); before approval the date the day would have if approved today (K-10)
  date: string;
  // Empty list = rest day
  exercises: PlanDayExercise[];
}

export interface PlanWeek {
  week: number;
  days: PlanDay[];
}

export interface PlanDetail {
  id: number;
  status: PlanStatus;
  createdAt: string;
  startDate: string | null;
  endDate: string | null;
  weeks: PlanWeek[];
}

// One reason a plan cannot be made (K-4): the page builds the sentence from `kind`
export type RiskReason =
  | { kind: 'red_flag'; key: string; label: string }
  | { kind: 'recent_surgery' }
  | { kind: 'trauma_history' };

export type PlanRequestResult = { outcome: 'created'; plan: PlanDetail } | { outcome: 'risky'; reasons: RiskReason[] };

export interface PlanDecision {
  plan: { id: number; status: PlanStatus; startDate: string | null; endDate: string | null };
}

export const planQueryKeys = {
  pending: ['plan', 'pending'] as const,
};

export function requestPlan(): Promise<PlanRequestResult> {
  return api.post<PlanRequestResult>('/plans', {});
}

export function fetchPendingPlan(signal?: AbortSignal): Promise<{ plan: PlanDetail | null }> {
  return api.get<{ plan: PlanDetail | null }>('/plans/pending', signal);
}

export function approvePlan(planId: number): Promise<PlanDecision> {
  return api.post<PlanDecision>(`/plans/${planId}/approve`);
}

export function rejectPlan(planId: number): Promise<PlanDecision> {
  return api.post<PlanDecision>(`/plans/${planId}/reject`);
}

// PL-1: asks for a plan. A created plan goes straight into the "pending" cache so PL-4 opens without a second call.
export function useRequestPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ['plan', 'request'],
    mutationFn: requestPlan,
    onSuccess: (result) => {
      if (result.outcome === 'created') queryClient.setQueryData(planQueryKeys.pending, { plan: result.plan });
    },
  });
}

// PL-4: the plan that waits for the user's decision. `staleTime: 0` so an old answer never shows a decided plan.
export function usePendingPlan() {
  return useQuery({
    queryKey: planQueryKeys.pending,
    queryFn: ({ signal }) => fetchPendingPlan(signal),
    staleTime: 0,
    refetchOnMount: 'always',
  });
}

// After a decision every other page (Today, My plan) must read the new state. The pending answer is left alone so PL-4
// does not flash its "no longer waiting" box while the page leaves; it is read again at the next visit (`staleTime: 0`).
function useAfterDecision() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({
      predicate: (query) => query.queryKey[0] !== 'session' && query.queryKey.join('/') !== planQueryKeys.pending.join('/'),
    });
  };
}

export function useApprovePlan() {
  const afterDecision = useAfterDecision();
  return useMutation({ mutationKey: ['plan', 'approve'], mutationFn: approvePlan, onSuccess: afterDecision });
}

export function useRejectPlan() {
  const afterDecision = useAfterDecision();
  return useMutation({ mutationKey: ['plan', 'reject'], mutationFn: rejectPlan, onSuccess: afterDecision });
}
