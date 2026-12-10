import { api } from './client.ts';

// API contract: docs/api/progress.md (server İP-25a). Dates are `YYYY-MM-DD` in Europe/Istanbul (K-10).
export type ProgressPlanStatus = 'active' | 'suspended' | 'under_review' | 'completed' | 'terminated';
export type ProgressWeekState = 'past' | 'current' | 'upcoming';

export interface ProgressPlan {
  id: number;
  status: ProgressPlanStatus;
  startDate: string;
  endDate: string;
  // null after the plan's last day
  currentWeek: number | null;
  currentWeekDay: number | null;
}

// K-17: locked exercises are left out of every count. `plannedUntilTodayCount` is K-20 (the user's view of D).
export interface ProgressSummary {
  percent: number;
  doneCount: number;
  totalCount: number;
  plannedUntilTodayCount: number;
  exerciseDayCount: number;
}

export interface ProgressWeek {
  week: number;
  startDate: string;
  endDate: string;
  state: ProgressWeekState;
  doneCount: number;
  totalCount: number;
  percent: number;
}

// One day with at least one mark: the day's averages (0-10, at most one decimal), K-12
export interface ProgressPoint {
  date: string;
  pain: number;
  difficulty: number;
}

// K-13 values for the chart lines; null when the rule cannot be read (no line is drawn)
export interface ProgressThresholds {
  pain: number;
  difficulty: number;
}

export type ProgressData =
  | { state: 'no_plan'; hasSurvey: boolean }
  | { state: 'pending_approval'; planId: number }
  | {
      state: 'plan';
      today: string;
      plan: ProgressPlan;
      summary: ProgressSummary;
      weeks: ProgressWeek[];
      series: ProgressPoint[];
      thresholds: ProgressThresholds | null;
    };

export type ProgressPlanData = Extract<ProgressData, { state: 'plan' }>;

export const progressQueryKeys = {
  current: ['progress'] as const,
};

export function fetchProgress(signal?: AbortSignal): Promise<ProgressData> {
  return api.get<ProgressData>('/progress', signal);
}
