import { api } from './client.ts';

// API of the statistics area (docs/api/statistics.md): AD-5, admin only (K-2). The answer holds totals only, never a
// person's score or answers (K-19, K-21). The server sends plain numbers; the page formats them.

export type SusResult = 'higher' | 'lower' | 'no_difference';

export interface SusStats {
  mean: number;
  // Sample standard deviation (n - 1)
  sd: number;
  // Null together with `p` and `result` when `sd` is 0 (the t-test is undefined)
  t: number | null;
  df: number;
  // Two-sided
  p: number | null;
  result: SusResult | null;
}

export interface SusBin {
  min: number;
  max: number;
  count: number;
}

export const PLAN_STATUSES = [
  'pending_approval',
  'active',
  'suspended',
  'under_review',
  'completed',
  'terminated',
] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

export interface Statistics {
  // ISO time (UTC)
  generatedAt: string;
  success: {
    // U (Denklem 3): `percent` is null when no plan is reviewed
    u: { reviewedPlans: number; suitablePlans: number; percent: number | null };
    // D (Denklem 4): `percent` is null when no item is planned yet
    d: { plannedItems: number; doneItems: number; percent: number | null };
  };
  sus: {
    n: number;
    target: number;
    benchmark: number;
    // Null while n < 2 (K-21)
    stats: SusStats | null;
    // Null while n < 2; else six 10-point ranges in ascending order
    distribution: SusBin[] | null;
  };
  plans: {
    total: number;
    byStatus: Record<PlanStatus, number>;
  };
}

export const statisticsQueryKeys = {
  all: ['admin', 'statistics'] as const,
};

export function fetchStatistics(signal?: AbortSignal): Promise<Statistics> {
  return api.get<Statistics>('/admin/statistics', signal);
}
