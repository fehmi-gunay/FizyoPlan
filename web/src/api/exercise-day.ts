import { api } from './client.ts';
import type { ExerciseDifficulty, PainRegion, PlanStatus, Suspension } from './today.ts';

// Contract of docs/api/exercise-day.md (server İP-23a, `server/src/exercise-day/contract.ts`). Dates are
// `YYYY-MM-DD` in Europe/Istanbul (K-10); the answer carries specialist texts only (exercise name, steps), never UI text.
export interface ExerciseFeedback {
  pain: number;
  difficulty: number;
  // Null when the user wrote none
  note: string | null;
  recordedAt: string;
}

export interface PlanExerciseDetail {
  id: number;
  planId: number;
  // Plan week 1-4 and day of that week 1-7
  week: number;
  weekDay: number;
  // The plan day this exercise belongs to (EX-1e shows it when `isToday` is false)
  date: string;
  isToday: boolean;
  planEndDate: string;
  mode: 'reps' | 'timed';
  sets: number;
  reps: number | null;
  durationSeconds: number | null;
  // EX-1d
  done: boolean;
  // EX-1h (K-17): no description, steps or video
  locked: boolean;
  // "Tamamladım" is shown exactly when this is true
  canMark: boolean;
  feedback: ExerciseFeedback | null;
  // K-13 values for the EX-2 warnings; null when the rule cannot be read (no warning is shown then)
  thresholds: { pain: number; difficulty: number } | null;
  exercise: {
    id: number;
    name: string;
    region: PainRegion;
    difficulty: ExerciseDifficulty;
    description: string | null;
    // One line per step, in order
    steps: string[] | null;
    videoUrl: string | null;
  };
}

export interface ExerciseDayResponse {
  planExercise: PlanExerciseDetail;
}

export interface CompleteBody {
  pain: number;
  difficulty: number;
  // Optional, at most 500 characters; left out when empty
  note?: string;
}

export interface CompleteResponse {
  feedback: { planExerciseId: number } & ExerciseFeedback;
  // The plan status after the save: `suspended` means a K-13 threshold was reached
  plan: { id: number; status: PlanStatus };
  suspension: Suspension | null;
}

export const NOTE_MAX_LENGTH = 500;

export const exerciseDayQueryKeys = {
  detail: (planExerciseId: number) => ['exercise-day', planExerciseId] as const,
};

export function fetchExerciseDay(planExerciseId: number, signal?: AbortSignal): Promise<ExerciseDayResponse> {
  return api.get<ExerciseDayResponse>(`/exercise-day/${planExerciseId}`, signal);
}

export function completeExercise(planExerciseId: number, body: CompleteBody): Promise<CompleteResponse> {
  return api.post<CompleteResponse>(`/exercise-day/${planExerciseId}/complete`, body);
}
