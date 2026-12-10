import type { SusStatus } from '../sus.ts';
import { registerMocks, type MockResponse } from './registry.ts';

// Mocks of the "sus" area (docs/api/sus.md). The state is chosen with `?mock=<name>` on the page address, e.g.
// `/kullanilabilirlik-anketi?mock=answered`:
//   offered (default) · snoozed · not_offered · answered   the status of SU-1 (SU-1a, SU-1d, "henüz açılmadı")
//   loading (60 s wait) · error (503) · offline (connection error)   the status call fails
//   submit_error (503) · submit_state (409 ERR_INVALID_STATE) · submit_slow (4 s wait)   "Gönder" fails or is slow
//   snooze_error (503)   "Sonra" fails
// After a successful "Gönder" or "Sonra" the status of this page load changes (answered / snoozed) until a reload.
// The Today card is drawn from the Today mock (`/?mock=completed` has `susOffer: true`); "Sonra" there only calls
// `POST /sus/snooze` and hides the card.

let answeredAt: string | null = null;
let snoozedUntil: string | null = null;

function scenario(): string {
  return new URLSearchParams(window.location.search).get('mock') ?? 'offered';
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function isIntegerInRange(value: unknown): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

async function status(): Promise<MockResponse> {
  const name = scenario();
  if (name === 'loading') await wait(60_000);
  if (name === 'error') return { status: 503, body: { code: 'ERR_DB_CONNECTION' } };
  // An answer outside the error contract is a connection error for the client
  if (name === 'offline') return { status: 400 };
  let body: SusStatus = { status: 'offered', snoozedUntil: null, answeredAt: null };
  if (name === 'snoozed') body = { status: 'snoozed', snoozedUntil: '2027-04-08', answeredAt: null };
  if (name === 'not_offered') body = { status: 'not_offered', snoozedUntil: null, answeredAt: null };
  if (name === 'answered') body = { status: 'answered', snoozedUntil: null, answeredAt: '2027-04-07T06:30:00.000Z' };
  if (answeredAt) body = { status: 'answered', snoozedUntil: null, answeredAt };
  else if (snoozedUntil && body.status === 'offered') body = { status: 'snoozed', snoozedUntil, answeredAt: null };
  return { status: 200, body };
}

async function answers({ body }: { body: unknown }): Promise<MockResponse> {
  const name = scenario();
  if (name === 'submit_slow') await wait(4000);
  if (name === 'submit_error') return { status: 503, body: { code: 'ERR_DB_CONNECTION' } };
  if (name === 'submit_state' || name === 'answered' || answeredAt) {
    return { status: 409, body: { code: 'ERR_INVALID_STATE' } };
  }
  const list = (body as { answers?: unknown } | undefined)?.answers;
  if (!Array.isArray(list) || list.length !== 10 || !list.every(isIntegerInRange)) {
    return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields: { answers: 'invalid' } } };
  }
  answeredAt = new Date().toISOString();
  return { status: 201, body: { answeredAt } };
}

function snooze(): MockResponse {
  const name = scenario();
  if (name === 'snooze_error') return { status: 503, body: { code: 'ERR_DB_CONNECTION' } };
  if (name === 'not_offered' || name === 'answered' || answeredAt) {
    return { status: 409, body: { code: 'ERR_INVALID_STATE' } };
  }
  snoozedUntil = '2027-04-08';
  return { status: 200, body: { status: 'snoozed', snoozedUntil } };
}

registerMocks([
  { method: 'GET', path: '/sus/status', respond: status },
  { method: 'POST', path: '/sus/answers', respond: answers },
  { method: 'POST', path: '/sus/snooze', respond: snooze },
]);
