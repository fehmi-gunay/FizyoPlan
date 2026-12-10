import { api } from './client.ts';
import type { ActivityLevel, ListOption, PainRegion } from './survey.ts';

// docs/api/profile.md (server: İP-35a). Dates "YYYY-MM-DD" (Europe/Istanbul), times ISO-8601 UTC.

export type SusStatus = 'not_offered' | 'offered' | 'snoozed' | 'answered';

export interface ProfileUser {
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string;
  age: number;
  createdAt: string;
}

// A survey as the profile shows it: with the age at that time and the labelled expert lists
export interface ProfileSurvey {
  id: number;
  createdAt: string;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  painRegions: PainRegion[];
  chronicConditions: ListOption[];
  redFlags: ListOption[];
  recentSurgery: boolean;
  traumaHistory: boolean;
}

export interface ProfileSus {
  status: SusStatus;
  snoozedUntil: string | null;
  answeredAt: string | null;
}

export interface Profile {
  user: ProfileUser;
  survey: ProfileSurvey | null;
  sus: ProfileSus;
}

export type DataPlanStatus = 'pending_approval' | 'active' | 'suspended' | 'under_review' | 'completed' | 'terminated';

export interface DataPlan {
  id: number;
  status: DataPlanStatus;
  startDate: string | null;
  endDate: string | null;
  doneCount: number;
  totalCount: number;
  percent: number;
  viewable: boolean;
}

export interface DataMark {
  planExerciseId: number;
  exerciseName: string;
  pain: number;
  difficulty: number;
  note: string | null;
}

export interface DataMarkDay {
  date: string;
  items: DataMark[];
}

export interface MyData {
  account: {
    firstName: string;
    lastName: string;
    email: string;
    birthDate: string;
    createdAt: string;
    kvkkConsentAt: string;
    lastSignInAt: string | null;
  };
  surveys: ProfileSurvey[];
  plans: DataPlan[];
  marks: DataMarkDay[];
  // The ten answers in item order; never a score (K-21)
  susAnswers: number[] | null;
  susAnsweredAt: string | null;
}

export const profileQueryKeys = {
  profile: ['profile', 'me'] as const,
  data: ['profile', 'data'] as const,
};

export function fetchProfile(signal?: AbortSignal): Promise<Profile> {
  return api.get<Profile>('/profile', signal);
}

export async function saveName(input: { firstName: string; lastName: string }): Promise<{ firstName: string; lastName: string }> {
  const answer = await api.patch<{ user: { firstName: string; lastName: string } }>('/profile', input);
  return answer.user;
}

export function fetchMyData(signal?: AbortSignal): Promise<MyData> {
  return api.get<MyData>('/profile/data', signal);
}

// K-22: the password travels in the body, so POST; 204 without a body
export async function deleteAccount(password: string): Promise<void> {
  await api.post<undefined>('/profile/delete', { password });
}
