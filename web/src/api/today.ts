import { api } from './client.ts';

// Contract of docs/api/today.md (server İP-12a, `server/src/today/contract.ts`). Dates are `YYYY-MM-DD` in
// Europe/Istanbul (K-10); the answer carries the texts of specialists only (exercise names), never UI text.
export type PainRegion = 'lower_back' | 'neck' | 'shoulder' | 'knee';
export type ExerciseDifficulty = 'easy' | 'medium' | 'hard';
export type PlanStatus =
  | 'pending_approval'
  | 'active'
  | 'suspended'
  | 'under_review'
  | 'completed'
  | 'rejected'
  | 'terminated';

export interface PlanRef {
  id: number;
  status: PlanStatus;
  // Null while the plan is `pending_approval`
  startDate: string | null;
  endDate: string | null;
}

export interface TodayExercise {
  // PlanExercise id: the address of EX-1 (`/egzersiz/:planExerciseId`)
  id: number;
  exerciseId: number;
  name: string;
  region: PainRegion;
  difficulty: ExerciseDifficulty;
  // `reps` = sets × reps, `timed` = sets × durationSeconds
  mode: 'reps' | 'timed';
  sets: number;
  reps: number;
  durationSeconds: number;
  done: boolean;
  // K-17: lost approval; cannot be marked, not counted
  locked: boolean;
  feedback: { pain: number; difficulty: number } | null;
  date: string;
  week: number;
  // Day of the plan, 1-28
  day: number;
}

export interface WeekStripDay {
  date: string;
  // 0 = rest day; locked exercises are left out
  total: number;
  done: number;
  isToday: boolean;
}

export interface TodayWeek {
  week: number;
  startDate: string;
  endDate: string;
  doneCount: number;
  totalCount: number;
  percent: number;
  days: WeekStripDay[];
}

export interface Suspension {
  suspendedAt: string;
  planExerciseId: number;
  exerciseName: string;
  // Empty when the threshold rule could not be read (K-13)
  reasons: { measure: 'pain' | 'difficulty'; value: number; threshold: number }[];
}

interface Base {
  date: string;
  // True = show the "Kullanılabilirlik anketi" card (K-21, İP-36b)
  susOffer: boolean;
}

export interface TodayNoSurvey extends Base {
  state: 'no_survey';
}
export interface TodayNoPlan extends Base {
  state: 'no_plan';
}
export interface TodayPendingApproval extends Base {
  state: 'pending_approval';
  plan: PlanRef;
}
export interface TodayActive extends Base {
  state: 'active';
  plan: PlanRef;
  week: number;
  // Day of the plan, 1-28
  day: number;
  isRestDay: boolean;
  // Display order: next first, pending, locked, done last
  exercises: TodayExercise[];
  // First pending exercise that is not locked; null when nothing is left today
  nextPlanExerciseId: number | null;
  doneCount: number;
  totalCount: number;
  missedThisWeek: TodayExercise[];
  // Null on the last plan day
  tomorrowExerciseCount: number | null;
  thisWeek: TodayWeek;
}
export interface TodaySuspended extends Base {
  state: 'suspended';
  plan: PlanRef;
  suspension: Suspension;
  // A survey was saved after the suspension (K-14): the button goes to PL-6b
  surveyUpdated: boolean;
  // Null when today is after the plan's last day
  thisWeek: TodayWeek | null;
}
export interface TodayUnderReview extends Base {
  state: 'under_review';
  plan: PlanRef;
}
export interface TodayCompleted extends Base {
  state: 'completed';
  plan: PlanRef;
  summary: { doneCount: number; totalCount: number; percent: number };
}

export type TodayResponse =
  | TodayNoSurvey
  | TodayNoPlan
  | TodayPendingApproval
  | TodayActive
  | TodaySuspended
  | TodayUnderReview
  | TodayCompleted;

export const todayQueryKeys = {
  today: ['today'] as const,
};

export function fetchToday(signal?: AbortSignal): Promise<TodayResponse> {
  return api.get<TodayResponse>('/today', signal);
}
