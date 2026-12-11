import type {
  PlanRef,
  TodayActive,
  TodayExercise,
  TodayResponse,
  TodayWeek,
  WeekStripDay,
} from '../today.ts';
import { registerMocks, type MockResponse } from './registry.ts';

// Mocks of GET /api/today (docs/api/today.md). Pick the state with `?mock=<name>` on the page address, e.g.
// `/?mock=rest`. No `mock` = `active`. Names:
//   no_survey (TD-1b) · no_plan (TD-1c) · pending (TD-1d) · active (TD-1a, with the SUS flag on) · after_mark (TD-1f)
//   rest (TD-1g) · done (TD-1h) · completed (TD-1i) · first_day (TD-1j) · locked (TD-1m) · suspended (TD-1e)
//   suspended_updated (survey saved after the suspension) · suspended_difficulty · under_review
//   loading (answers after 60 s, TD-1k) · error (503, TD-1l) · offline (no connection, TD-1l)

type Kind = Pick<TodayExercise, 'exerciseId' | 'name' | 'region' | 'difficulty' | 'mode' | 'sets' | 'reps' | 'durationSeconds'>;

const KEDI: Kind = { exerciseId: 11, name: 'Kedi-deve esnetmesi', region: 'lower_back', difficulty: 'easy', mode: 'reps', sets: 2, reps: 10, durationSeconds: null };
const KOPRU: Kind = { exerciseId: 12, name: 'Köprü kurma', region: 'lower_back', difficulty: 'medium', mode: 'reps', sets: 3, reps: 12, durationSeconds: null };
const CENE: Kind = { exerciseId: 21, name: 'Çene içe çekme', region: 'neck', difficulty: 'easy', mode: 'timed', sets: 2, reps: null, durationSeconds: 30 };
const BOYUN: Kind = { exerciseId: 22, name: 'Boyun yana esnetme', region: 'neck', difficulty: 'easy', mode: 'timed', sets: 2, reps: null, durationSeconds: 20 };

function exercise(
  id: number,
  kind: Kind,
  where: { date: string; week: number; day: number },
  state: { done?: boolean; locked?: boolean; pain?: number; difficulty?: number } = {},
  dose: Partial<Kind> = {},
): TodayExercise {
  return {
    id,
    ...kind,
    ...dose,
    ...where,
    done: state.done ?? false,
    locked: state.locked ?? false,
    feedback: state.done ? { pain: state.pain ?? 2, difficulty: state.difficulty ?? 3 } : null,
  };
}

function strip(start: string, today: string, totals: [number, number][]): WeekStripDay[] {
  return totals.map(([total, done], index) => {
    const date = new Date(`${start}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + index);
    const iso = date.toISOString().slice(0, 10);
    return { date: iso, total, done, isToday: iso === today };
  });
}

function week(n: number, start: string, end: string, days: WeekStripDay[]): TodayWeek {
  const doneCount = days.reduce((sum, d) => sum + d.done, 0);
  const totalCount = days.reduce((sum, d) => sum + d.total, 0);
  return { week: n, startDate: start, endDate: end, doneCount, totalCount, percent: totalCount ? Math.round((doneCount * 100) / totalCount) : 0, days };
}

const planRef = (status: PlanRef['status'], start: string | null = '2027-03-22', end: string | null = '2027-04-18'): PlanRef => ({
  id: 7,
  status,
  startDate: start,
  endDate: end,
});

// 7 April, Wednesday, 3rd week, 3rd day (day 17): the main moment of the design
const W3 = { week: 3 };
const today7 = { date: '2027-04-07', ...W3, day: 17 };
const missed6 = exercise(7046, CENE, { date: '2027-04-06', ...W3, day: 16 });

function active(): TodayActive {
  const days = strip('2027-04-05', '2027-04-07', [[4, 4], [4, 3], [4, 1], [4, 0], [0, 0], [4, 0], [0, 0]]);
  return {
    state: 'active',
    date: '2027-04-07',
    susOffer: true,
    plan: planRef('active'),
    week: 3,
    day: 17,
    isRestDay: false,
    exercises: [
      exercise(7049, KOPRU, today7),
      exercise(7050, CENE, today7),
      exercise(7051, BOYUN, today7),
      exercise(7048, KEDI, today7, { done: true, pain: 2, difficulty: 3 }),
    ],
    nextPlanExerciseId: 7049,
    doneCount: 1,
    totalCount: 4,
    missedThisWeek: [missed6],
    tomorrowExerciseCount: 4,
    thisWeek: week(3, '2027-04-05', '2027-04-11', days),
  };
}

function afterMark(): TodayActive {
  const base = active();
  const days = base.thisWeek.days.map((d) => (d.isToday ? { ...d, done: 2 } : d));
  return {
    ...base,
    exercises: [
      exercise(7050, CENE, today7),
      exercise(7051, BOYUN, today7),
      exercise(7049, KOPRU, today7, { done: true, pain: 3, difficulty: 4 }),
      exercise(7048, KEDI, today7, { done: true, pain: 2, difficulty: 3 }),
    ],
    nextPlanExerciseId: 7050,
    doneCount: 2,
    thisWeek: week(3, '2027-04-05', '2027-04-11', days),
  };
}

function done(): TodayActive {
  const days = strip('2027-04-05', '2027-04-07', [[4, 4], [4, 3], [4, 4], [4, 0], [0, 0], [4, 0], [0, 0]]);
  return {
    ...active(),
    exercises: [
      exercise(7048, KEDI, today7, { done: true, pain: 2, difficulty: 3 }),
      exercise(7049, KOPRU, today7, { done: true, pain: 3, difficulty: 4 }),
      exercise(7050, CENE, today7, { done: true, pain: 1, difficulty: 2 }),
      exercise(7051, BOYUN, today7, { done: true, pain: 2, difficulty: 2 }),
    ],
    nextPlanExerciseId: null,
    doneCount: 4,
    thisWeek: week(3, '2027-04-05', '2027-04-11', days),
  };
}

function rest(): TodayActive {
  const days = strip('2027-04-05', '2027-04-09', [[4, 4], [4, 3], [4, 4], [4, 4], [0, 0], [4, 0], [0, 0]]);
  return {
    ...active(),
    date: '2027-04-09',
    day: 19,
    isRestDay: true,
    exercises: [],
    nextPlanExerciseId: null,
    doneCount: 0,
    totalCount: 0,
    tomorrowExerciseCount: 4,
    thisWeek: week(3, '2027-04-05', '2027-04-11', days),
  };
}

function firstDay(): TodayActive {
  const at = { date: '2027-03-22', week: 1, day: 1 };
  const days = strip('2027-03-22', '2027-03-22', [[4, 0], [4, 0], [4, 0], [4, 0], [0, 0], [4, 0], [0, 0]]);
  return {
    state: 'active',
    date: '2027-03-22',
    susOffer: false,
    plan: planRef('active'),
    week: 1,
    day: 1,
    isRestDay: false,
    exercises: [
      exercise(7001, KEDI, at, {}, { reps: 8 }),
      exercise(7002, KOPRU, at, {}, { sets: 2, reps: 10 }),
      exercise(7003, CENE, at, {}, { durationSeconds: 20 }),
      exercise(7004, BOYUN, at, {}, { durationSeconds: 15 }),
    ],
    nextPlanExerciseId: 7001,
    doneCount: 0,
    totalCount: 4,
    missedThisWeek: [],
    tomorrowExerciseCount: 4,
    thisWeek: week(1, '2027-03-22', '2027-03-28', days),
  };
}

function locked(): TodayActive {
  const at = { date: '2027-04-13', week: 4, day: 23 };
  const days = strip('2027-04-12', '2027-04-13', [[3, 3], [3, 0], [3, 0], [3, 0], [0, 0], [3, 0], [0, 0]]);
  return {
    state: 'active',
    date: '2027-04-13',
    susOffer: false,
    plan: planRef('active'),
    week: 4,
    day: 23,
    isRestDay: false,
    exercises: [
      exercise(7101, KEDI, at, {}, { sets: 3, reps: 10 }),
      exercise(7102, KOPRU, at),
      exercise(7103, CENE, at, {}, { sets: 3 }),
      exercise(7104, BOYUN, at, { locked: true }, { durationSeconds: 25 }),
    ],
    nextPlanExerciseId: 7101,
    doneCount: 0,
    totalCount: 3,
    missedThisWeek: [],
    tomorrowExerciseCount: 3,
    thisWeek: week(4, '2027-04-12', '2027-04-18', days),
  };
}

function suspended(measure: 'pain' | 'difficulty', value: number, surveyUpdated: boolean): TodayResponse {
  const days = strip('2027-04-05', '2027-04-07', [[4, 4], [4, 3], [4, 2], [4, 0], [0, 0], [4, 0], [0, 0]]);
  return {
    state: 'suspended',
    date: '2027-04-07',
    susOffer: false,
    plan: planRef('suspended'),
    suspension: {
      suspendedAt: '2027-04-07T06:45:00.000Z',
      planExerciseId: 7049,
      exerciseName: 'Köprü kurma',
      reasons: [{ measure, value, threshold: value }],
    },
    surveyUpdated,
    thisWeek: week(3, '2027-04-05', '2027-04-11', days),
  };
}

const states: Record<string, () => TodayResponse> = {
  no_survey: () => ({ state: 'no_survey', date: '2027-03-22', susOffer: false }),
  no_plan: () => ({ state: 'no_plan', date: '2027-03-22', susOffer: false }),
  pending: () => ({ state: 'pending_approval', date: '2027-03-22', susOffer: false, plan: planRef('pending_approval', null, null) }),
  active,
  after_mark: afterMark,
  rest,
  done,
  first_day: firstDay,
  locked,
  suspended: () => suspended('pain', 7, false),
  suspended_updated: () => suspended('pain', 7, true),
  suspended_difficulty: () => suspended('difficulty', 9, false),
  under_review: () => ({ state: 'under_review', date: '2027-04-07', susOffer: false, plan: planRef('under_review') }),
  completed: () => ({
    state: 'completed',
    date: '2027-04-19',
    susOffer: true,
    plan: planRef('completed'),
    summary: { doneCount: 72, totalCount: 80, percent: 90 },
  }),
};

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function respond(): Promise<MockResponse> {
  const name = new URLSearchParams(window.location.search).get('mock') ?? 'active';
  if (name === 'loading') await wait(60_000);
  if (name === 'error') return { status: 503, body: { code: 'ERR_DB_CONNECTION' } };
  // An answer outside the error contract is a connection error for the client
  if (name === 'offline') return { status: 400 };
  const build = states[name] ?? active;
  return { status: 200, body: build() };
}

registerMocks([{ method: 'GET', path: '/today', respond }]);
