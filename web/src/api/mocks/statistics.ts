import type { Statistics, SusBin } from '../statistics.ts';
import { registerMocks, type MockResponse } from './registry.ts';

// Mocks of the "statistics" area (docs/api/statistics.md). The state is chosen with `?mock=<name>` on the page address,
// e.g. `/panel/istatistik?mock=one&mockRole=admin`:
//   full (default)   AD-5a: 9 answers, mean above 68 (target note "9 cevap var; hedef en az 15.")
//   one              AD-5c: one answer (needs-two info box, no statistics)
//   two              two answers (the smallest case with statistics)
//   empty            AD-5d: nothing yet (U and D "Henüz yok", "Henüz plan yok.")
//   lower · nodiff   the other two result boxes (mean below 68, no significant difference)
//   tiny             p below 0,001 ("p < 0,001")
//   sd0              all answers equal: only n, mean and s (t, p and result null)
//   reached          16 answers: no target note
//   loading (60 s wait) · error (503) · offline (connection error) · forbidden (403 ERR_FORBIDDEN, an expert)
// `?mockRole=expert` shows GE-2 "izin yok" for the page itself (the router guard), without this mock.

function bins(counts: readonly number[]): SusBin[] {
  const edges: [number, number][] = [
    [0, 49.9],
    [50, 59.9],
    [60, 69.9],
    [70, 79.9],
    [80, 89.9],
    [90, 100],
  ];
  return edges.map(([min, max], index) => ({ min, max, count: counts[index] ?? 0 }));
}

const byStatus = { pending_approval: 2, active: 18, suspended: 1, under_review: 0, completed: 9, terminated: 7 };

const full: Statistics = {
  generatedAt: '2027-04-07T06:50:00.000Z',
  success: {
    u: { reviewedPlans: 31, suitablePlans: 28, percent: 90.3 },
    d: { plannedItems: 1486, doneItems: 1204, percent: 81 },
  },
  sus: {
    n: 9,
    target: 15,
    benchmark: 68,
    stats: { mean: 77.8, sd: 7.35, t: 4, df: 8, p: 0.0039, result: 'higher' },
    distribution: bins([0, 0, 1, 4, 3, 1]),
  },
  plans: { total: 37, byStatus },
};

const empty: Statistics = {
  generatedAt: '2027-03-01T08:00:00.000Z',
  success: {
    u: { reviewedPlans: 0, suitablePlans: 0, percent: null },
    d: { plannedItems: 0, doneItems: 0, percent: null },
  },
  sus: { n: 0, target: 15, benchmark: 68, stats: null, distribution: null },
  plans: {
    total: 0,
    byStatus: { pending_approval: 0, active: 0, suspended: 0, under_review: 0, completed: 0, terminated: 0 },
  },
};

const states: Record<string, () => Statistics> = {
  full: () => full,
  one: () => ({ ...full, sus: { ...full.sus, n: 1, stats: null, distribution: null } }),
  two: () => ({
    ...full,
    sus: {
      ...full.sus,
      n: 2,
      stats: { mean: 72.5, sd: 3.54, t: 1.78, df: 1, p: 0.326, result: 'no_difference' },
      distribution: bins([0, 0, 0, 1, 1, 0]),
    },
  }),
  empty: () => empty,
  lower: () => ({
    ...full,
    sus: {
      ...full.sus,
      stats: { mean: 58.4, sd: 6.2, t: -4.65, df: 8, p: 0.0017, result: 'lower' },
      distribution: bins([0, 4, 4, 1, 0, 0]),
    },
  }),
  nodiff: () => ({
    ...full,
    sus: {
      ...full.sus,
      stats: { mean: 70.1, sd: 12.4, t: 0.51, df: 8, p: 0.621, result: 'no_difference' },
      distribution: bins([0, 1, 2, 3, 2, 1]),
    },
  }),
  tiny: () => ({
    ...full,
    sus: {
      ...full.sus,
      n: 16,
      stats: { mean: 85.2, sd: 4.1, t: 16.6, df: 15, p: 0.0000001, result: 'higher' },
      distribution: bins([0, 0, 0, 3, 9, 4]),
    },
  }),
  sd0: () => ({
    ...full,
    sus: {
      ...full.sus,
      n: 3,
      stats: { mean: 75, sd: 0, t: null, df: 2, p: null, result: null },
      distribution: bins([0, 0, 0, 3, 0, 0]),
    },
  }),
  reached: () => ({
    ...full,
    sus: {
      ...full.sus,
      n: 16,
      stats: { mean: 74.2, sd: 8.9, t: 2.78, df: 15, p: 0.014, result: 'higher' },
      distribution: bins([0, 1, 2, 6, 5, 2]),
    },
  }),
};

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function respond(): Promise<MockResponse> {
  const name = new URLSearchParams(window.location.search).get('mock') ?? 'full';
  if (name === 'loading') await wait(60_000);
  if (name === 'error') return { status: 503, body: { code: 'ERR_DB_CONNECTION' } };
  if (name === 'forbidden') return { status: 403, body: { code: 'ERR_FORBIDDEN' } };
  // An answer outside the error contract is a connection error for the client
  if (name === 'offline') return { status: 400 };
  const build = states[name] ?? states.full;
  return { status: 200, body: build?.() };
}

registerMocks([{ method: 'GET', path: '/admin/statistics', respond }]);
