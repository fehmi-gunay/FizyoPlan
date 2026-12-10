import type { db } from '../db/client.js';
import type { SusStatus } from '../sus/contract.js';

// Seam to the SUS area (İP-36a builds `SusResponse`). Until it is in main these are inert; the lead connects them after
// that package merges. Never expose a score (K-21).

/** A transaction (or the database) of the deletion. */
export type DeleteExecutor = Pick<typeof db, 'delete' | 'select' | 'update'>;

/** The SUS card state shown on ST-1. */
export function readSusStatus(userId: number, now: Date): Promise<SusStatus> {
  void [userId, now];
  // TODO(İP-36a): replace with the SUS status function of the sus area
  return Promise.resolve({ status: 'not_offered', snoozedUntil: null, answeredAt: null });
}

/** The ten answers and their time, or null while not answered (ST-3 "my data"). */
export function readSusAnswers(userId: number): Promise<{ answers: number[]; answeredAt: Date } | null> {
  void userId;
  // TODO(İP-36a): replace with `readSusAnswers(userId)` of the sus area
  return Promise.resolve(null);
}

/** Deletes every SUS row of the user inside the deletion transaction (K-22). */
export function deleteSusData(tx: DeleteExecutor, userId: number): Promise<void> {
  void [tx, userId];
  // TODO(İP-36a): replace with `deleteSusData(tx, userId)` of the sus area, and add its "no SusResponse row remains" test
  return Promise.resolve();
}
