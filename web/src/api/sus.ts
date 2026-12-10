import { api } from './client.ts';

// API of the SUS area (docs/api/sus.md): the status of the offer, the ten answers and "Sonra". No answer of this area
// ever carries a score (K-21): the user never sees it.

export type SusStatusName = 'not_offered' | 'offered' | 'snoozed' | 'answered';

export interface SusStatus {
  status: SusStatusName;
  // First day (Europe/Istanbul, "YYYY-MM-DD") the card shows again; only for `snoozed`
  snoozedUntil: string | null;
  // ISO time; only for `answered`
  answeredAt: string | null;
}

export interface SusSnoozeResult {
  status: 'snoozed';
  snoozedUntil: string;
}

export const SUS_ITEM_COUNT = 10;

export const susQueryKeys = {
  status: ['sus', 'status'] as const,
};

export function fetchSusStatus(signal?: AbortSignal): Promise<SusStatus> {
  return api.get<SusStatus>('/sus/status', signal);
}

// `answers`: ten whole numbers 1-5, item 1 first
export function submitSusAnswers(answers: readonly number[]): Promise<{ answeredAt: string }> {
  return api.post<{ answeredAt: string }>('/sus/answers', { answers });
}

export function snoozeSus(): Promise<SusSnoozeResult> {
  return api.post<SusSnoozeResult>('/sus/snooze');
}
