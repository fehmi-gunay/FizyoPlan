import type { PlanDay, PlanDayExercise, PlanDetail, PlanRegion, PlanRequestResult } from '../plan.ts';
import { registerMocks, type MockResponse } from './registry.ts';

// Mocks of the "plan" area (docs/api/plan.md). The state is chosen with `?mock=<state>` in the page address; the choice
// is kept for the rest of the page load (the pages move on without the query), `?mock=reset` clears it.
//   PL-1 request:  created (default) · slow (answers after 14 s: PL-1b) · risky · risky-all (three reasons) ·
//                  invalid (PL-3a) · noexercise (PL-3b) · ai (PL-3c, also: ruleerror · dberror) · ratelimit (PL-3d) ·
//                  conflict (ERR_INVALID_STATE: goes on to PL-4) · offline (no connection)
//   PL-4 pending:  (default: a plan) · none (no plan waits) · loaderror (server error) · slowload (4 s, skeleton)
//   PL-4 decision: approve-conflict · reject-conflict (ERR_INVALID_STATE) · approve-error · reject-error (server error)
let current = '';

function mockState(): string {
  const requested = new URLSearchParams(window.location.search).get('mock');
  if (requested === 'reset') current = '';
  else if (requested) current = requested;
  return current;
}

// Doses of the design (ekranlar.md § 1.1): week 1 … 4
const exercises: { name: string; region: PlanRegion; difficulty: PlanDayExercise['difficulty']; mode: 'reps' | 'timed'; doses: [number, number][] }[] = [
  { name: 'Kedi-deve esnetmesi', region: 'lower_back', difficulty: 'easy', mode: 'reps', doses: [[2, 8], [2, 10], [2, 10], [3, 10]] },
  { name: 'Köprü kurma', region: 'lower_back', difficulty: 'medium', mode: 'reps', doses: [[2, 10], [3, 10], [3, 12], [3, 12]] },
  { name: 'Çene içe çekme', region: 'neck', difficulty: 'easy', mode: 'timed', doses: [[2, 20], [2, 25], [2, 30], [3, 30]] },
  { name: 'Boyun yana esnetme', region: 'neck', difficulty: 'easy', mode: 'timed', doses: [[2, 15], [2, 20], [2, 20], [2, 25]] },
];

function isoDay(offset: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function buildPlan(): PlanDetail {
  let id = 7000;
  return {
    id: 7,
    status: 'pending_approval',
    createdAt: new Date().toISOString(),
    startDate: null,
    endDate: null,
    weeks: [0, 1, 2, 3].map((w) => ({
      week: w + 1,
      days: [1, 2, 3, 4, 5, 6, 7].map((d): PlanDay => {
        // Days 5 and 7 are rest days (the example plan)
        const rest = d === 5 || d === 7;
        return {
          day: d,
          date: isoDay(w * 7 + d - 1),
          exercises: rest
            ? []
            : exercises.map((e, i): PlanDayExercise => {
                const [sets, amount] = e.doses[w];
                id += 1;
                return {
                  id,
                  exerciseId: 11 + i,
                  name: e.name,
                  region: e.region,
                  difficulty: e.difficulty,
                  mode: e.mode,
                  sets,
                  reps: e.mode === 'reps' ? amount : null,
                  durationSeconds: e.mode === 'timed' ? amount : null,
                  done: false,
                  locked: false,
                  feedback: null,
                };
              }),
        };
      }),
    })),
  };
}

const fail = (status: number, code: string): MockResponse => ({ status, body: { code } });

registerMocks([
  {
    method: 'POST',
    path: '/plans',
    // The real request takes up to 30 s; the mock is short unless `slow` is asked for
    delayMs: 2500,
    respond: async () => {
      switch (mockState()) {
        case 'slow':
          await new Promise((resolve) => setTimeout(resolve, 14_000));
          break;
        case 'risky': {
          const body: PlanRequestResult = {
            outcome: 'risky',
            reasons: [
              { kind: 'red_flag', key: 'night_pain', label: 'Geceleri geçmeyen ağrı' },
              { kind: 'recent_surgery' },
            ],
          };
          return { status: 200, body };
        }
        case 'risky-all': {
          const body: PlanRequestResult = {
            outcome: 'risky',
            reasons: [
              { kind: 'red_flag', key: 'night_pain', label: 'Geceleri geçmeyen ağrı' },
              { kind: 'recent_surgery' },
              { kind: 'trauma_history' },
            ],
          };
          return { status: 200, body };
        }
        case 'invalid':
          return fail(400, 'ERR_INVALID_INPUT');
        case 'noexercise':
          return fail(422, 'ERR_PLAN_NOT_CREATED');
        case 'ai':
          return fail(504, 'ERR_AI_TIMEOUT');
        case 'ruleerror':
          return fail(500, 'ERR_RULE_NOT_FOUND');
        case 'dberror':
          return fail(503, 'ERR_DB_CONNECTION');
        case 'ratelimit':
          return fail(429, 'ERR_RATE_LIMITED');
        case 'conflict':
          return fail(409, 'ERR_INVALID_STATE');
        default:
          break;
      }
      const body: PlanRequestResult = { outcome: 'created', plan: buildPlan() };
      return { status: 201, body };
    },
  },
  {
    method: 'GET',
    path: '/plans/pending',
    respond: async () => {
      switch (mockState()) {
        case 'none':
          return { status: 200, body: { plan: null } };
        case 'loaderror':
          return fail(503, 'ERR_DB_CONNECTION');
        case 'slowload':
          await new Promise((resolve) => setTimeout(resolve, 4000));
          break;
        default:
          break;
      }
      return { status: 200, body: { plan: buildPlan() } };
    },
  },
  {
    method: 'POST',
    path: '/plans/:planId/approve',
    respond: ({ params }) => {
      const state = mockState();
      if (state === 'approve-conflict') return fail(409, 'ERR_INVALID_STATE');
      if (state === 'approve-error') return fail(503, 'ERR_DB_CONNECTION');
      return {
        status: 200,
        body: { plan: { id: Number(params.planId), status: 'active', startDate: isoDay(0), endDate: isoDay(27) } },
      };
    },
  },
  {
    method: 'POST',
    path: '/plans/:planId/reject',
    respond: ({ params }) => {
      const state = mockState();
      if (state === 'reject-conflict') return fail(409, 'ERR_INVALID_STATE');
      if (state === 'reject-error') return fail(503, 'ERR_DB_CONNECTION');
      return {
        status: 200,
        body: { plan: { id: Number(params.planId), status: 'terminated', startDate: null, endDate: null } },
      };
    },
  },
]);
