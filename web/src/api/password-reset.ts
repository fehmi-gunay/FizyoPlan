import { api } from './client.ts';
import type { SessionUser } from './auth.ts';

// Contract: docs/api/password-reset.md (K-23)

export interface ResetRequestAnswer {
  // The wait before a new code is useful; the same answer for an unknown email
  resendAfterSeconds: number;
}

export interface ResetConfirmInput {
  email: string;
  // Exactly 6 digits, sent as a string
  code: string;
  // The new secret the user typed; the "repeat" field is checked in the page only
  password: string;
}

export function requestReset(email: string): Promise<ResetRequestAnswer> {
  return api.post<ResetRequestAnswer>('/password-reset/request', { email });
}

// The answer signs the user in (session cookie); the page starts the session with the returned user
export async function confirmReset(input: ResetConfirmInput): Promise<SessionUser> {
  const answer = await api.post<{ user: SessionUser }>('/password-reset/confirm', input);
  return answer.user;
}
