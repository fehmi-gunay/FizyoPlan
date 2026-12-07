import { api } from './client.ts';

// KAPSAM § 6 field limits, § 4.3 K-3. The server answers with the same shapes (İP-10a).
export type ActivityLevel = 'low' | 'medium' | 'high';
export type PainRegion = 'lower_back' | 'neck' | 'shoulder' | 'knee';

export const ACTIVITY_LEVELS: readonly ActivityLevel[] = ['low', 'medium', 'high'];
// The order of the API contract; the summary lists regions in it ("Bel, boyun", ekranlar.md § 5.2 SV-1g)
export const PAIN_REGIONS: readonly PainRegion[] = ['lower_back', 'neck', 'shoulder', 'knee'];

// One item of an expert list (chronic conditions, red-flag symptoms): Turkish content from the database, shown as given
export interface ListOption {
  key: string;
  label: string;
}

export interface SurveyOptions {
  chronicConditions: ListOption[];
  redFlags: ListOption[];
}

export interface Survey {
  id: number;
  createdAt: string;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  painRegions: PainRegion[];
  chronicConditions: string[];
  redFlags: string[];
  recentSurgery: boolean;
  traumaHistory: boolean;
}

// `age` comes from the server (the session user has no birth date); `survey` is null before the first one
export interface CurrentSurvey {
  age: number;
  survey: Survey | null;
}

// "Hiçbiri" is an empty array, never an item
export interface SurveyInput {
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  painRegions: PainRegion[];
  chronicConditions: string[];
  redFlags: string[];
  recentSurgery: boolean;
  traumaHistory: boolean;
}

export const surveyQueryKeys = {
  options: ['survey', 'options'] as const,
  current: ['survey', 'current'] as const,
};

export function fetchSurveyOptions(signal?: AbortSignal): Promise<SurveyOptions> {
  return api.get<SurveyOptions>('/survey/options', signal);
}

export function fetchCurrentSurvey(signal?: AbortSignal): Promise<CurrentSurvey> {
  return api.get<CurrentSurvey>('/surveys/current', signal);
}

export async function saveSurvey(input: SurveyInput): Promise<Survey> {
  const answer = await api.post<{ survey: Survey }>('/surveys', input);
  return answer.survey;
}
