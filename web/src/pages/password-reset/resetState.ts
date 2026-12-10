// What AU-3 hands to AU-4 (and AU-4 back to AU-3) in the router state: the email and when a new code may be asked.
// The state lives in the history entry, so a reload of AU-4 keeps both; a visit without it goes back to AU-3.
export interface ResetState {
  email: string;
  // Epoch milliseconds: the end of the 60 s wait (AU-4 only)
  resendAvailableAt?: number;
}

export function readResetState(state: unknown): ResetState | null {
  if (typeof state !== 'object' || state === null) return null;
  const { email, resendAvailableAt } = state as Record<string, unknown>;
  if (typeof email !== 'string' || email === '') return null;
  return { email, resendAvailableAt: typeof resendAvailableAt === 'number' ? resendAvailableAt : undefined };
}

export function formatWait(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
