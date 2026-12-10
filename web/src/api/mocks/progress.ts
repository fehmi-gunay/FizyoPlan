import type { ProgressData, ProgressPlanData, ProgressPoint, ProgressWeek } from '../progress.ts';
import { registerMocks } from './registry.ts';

// Mocks of the "progress" area (docs/api/progress.md). Pick the state with the page address, e.g.
// `/ilerleme?mockRole=user&mockProgress=suspended`. Without the parameter the answer is PR-1a (the main case).
//   active (default) PR-1a · new PR-1c (plan started today, no marks) · noplan PR-1d · nosurvey PR-1d, no survey yet
//   pending PR-1d, plan waits for approval · suspended · completed · terminated · underreview
//   nothresholds (no threshold lines) · longplan (28 exercise days) · oneday (a single day of data)
//   slow (loading state, 4 s) · error (500 ERR_DB_CONNECTION) · offline (no connection) · forbidden (403)
const QUERY_PARAM = 'mockProgress';

// The 13 exercise days of ekranlar.md § 1.1 İP-22 (22 March - 7 April 2027): [date, pain, difficulty]
const SAMPLE_DAYS: readonly [string, number, number][] = [
  ['2027-03-22', 3.8, 5.0],
  ['2027-03-23', 3.5, 4.8],
  ['2027-03-24', 3.6, 4.6],
  ['2027-03-26', 3.2, 4.4],
  ['2027-03-27', 3.4, 4.2],
  ['2027-03-28', 3.0, 4.0],
  ['2027-03-29', 2.9, 4.0],
  ['2027-03-31', 2.8, 3.8],
  ['2027-04-01', 2.6, 3.6],
  ['2027-04-03', 2.5, 3.4],
  ['2027-04-04', 2.4, 3.2],
  ['2027-04-06', 2.2, 3.1],
  ['2027-04-07', 2.0, 3.0],
];

function points(days: readonly (readonly [string, number, number])[]): ProgressPoint[] {
  return days.map(([date, pain, difficulty]) => ({ date, pain, difficulty }));
}

const weeks: ProgressWeek[] = [
  { week: 1, startDate: '2027-03-22', endDate: '2027-03-28', state: 'past', doneCount: 17, totalCount: 20, percent: 85 },
  { week: 2, startDate: '2027-03-29', endDate: '2027-04-04', state: 'past', doneCount: 16, totalCount: 20, percent: 80 },
  { week: 3, startDate: '2027-04-05', endDate: '2027-04-11', state: 'current', doneCount: 8, totalCount: 20, percent: 40 },
  { week: 4, startDate: '2027-04-12', endDate: '2027-04-18', state: 'upcoming', doneCount: 0, totalCount: 20, percent: 0 },
];

function active(): ProgressPlanData {
  return {
    state: 'plan',
    today: '2027-04-07',
    plan: { id: 7, status: 'active', startDate: '2027-03-22', endDate: '2027-04-18', currentWeek: 3, currentWeekDay: 3 },
    summary: { percent: 51, doneCount: 41, totalCount: 80, plannedUntilTodayCount: 52, exerciseDayCount: 13 },
    weeks,
    series: points(SAMPLE_DAYS),
    thresholds: { pain: 7, difficulty: 9 },
  };
}

function fresh(): ProgressPlanData {
  return {
    state: 'plan',
    today: '2027-03-22',
    plan: { id: 7, status: 'active', startDate: '2027-03-22', endDate: '2027-04-18', currentWeek: 1, currentWeekDay: 1 },
    summary: { percent: 0, doneCount: 0, totalCount: 80, plannedUntilTodayCount: 4, exerciseDayCount: 0 },
    weeks: weeks.map((w) => ({
      ...w,
      state: w.week === 1 ? 'current' : 'upcoming',
      doneCount: 0,
      percent: 0,
    })),
    series: [],
    thresholds: { pain: 7, difficulty: 9 },
  };
}

// Plan suspended on 7 April: the day that suspended it has pain 7 (on the threshold line)
function suspended(): ProgressPlanData {
  const base = active();
  return {
    ...base,
    plan: { ...base.plan, status: 'suspended' },
    series: points([...SAMPLE_DAYS.slice(0, 12), ['2027-04-07', 7.0, 6.5]]),
  };
}

function completed(): ProgressPlanData {
  const base = active();
  return {
    ...base,
    today: '2027-04-20',
    plan: { ...base.plan, status: 'completed', currentWeek: null, currentWeekDay: null },
    summary: { percent: 90, doneCount: 72, totalCount: 80, plannedUntilTodayCount: 80, exerciseDayCount: 25 },
    weeks: [
      { ...weeks[0], doneCount: 18, percent: 90 },
      { ...weeks[1], doneCount: 18, percent: 90 },
      { ...weeks[2], state: 'past', doneCount: 18, percent: 90 },
      { ...weeks[3], state: 'past', doneCount: 18, totalCount: 20, percent: 90 },
    ],
  };
}

// 28 exercise days to see the axis labels thin out
function longPlan(): ProgressPlanData {
  const days: [string, number, number][] = [];
  for (let i = 0; i < 28; i += 1) {
    const date = new Date(Date.UTC(2027, 2, 22 + i));
    const iso = date.toISOString().slice(0, 10);
    days.push([iso, Math.round((6 - i * 0.15 + (i % 3) * 0.4) * 10) / 10, Math.round((7 - i * 0.12) * 10) / 10]);
  }
  const base = completed();
  return { ...base, summary: { ...base.summary, exerciseDayCount: 28 }, series: points(days) };
}

function scenario(name: string): ProgressData | { status: number; code: string } {
  switch (name) {
    case 'new':
      return fresh();
    case 'noplan':
      return { state: 'no_plan', hasSurvey: true };
    case 'nosurvey':
      return { state: 'no_plan', hasSurvey: false };
    case 'pending':
      return { state: 'pending_approval', planId: 7 };
    case 'suspended':
      return suspended();
    case 'completed':
      return completed();
    case 'terminated': {
      const base = completed();
      return { ...base, plan: { ...base.plan, status: 'terminated' } };
    }
    case 'underreview': {
      const base = suspended();
      return { ...base, plan: { ...base.plan, status: 'under_review' } };
    }
    case 'nothresholds':
      return { ...active(), thresholds: null };
    case 'longplan':
      return longPlan();
    case 'oneday': {
      const base = active();
      return { ...base, summary: { ...base.summary, exerciseDayCount: 1 }, series: points([SAMPLE_DAYS[0]]) };
    }
    case 'error':
      return { status: 503, code: 'ERR_DB_CONNECTION' };
    case 'forbidden':
      return { status: 403, code: 'ERR_FORBIDDEN' };
    default:
      return active();
  }
}

registerMocks([
  {
    method: 'GET',
    path: '/progress',
    respond: async () => {
      const name = new URLSearchParams(window.location.search).get(QUERY_PARAM) ?? 'active';
      if (name === 'slow') await new Promise((resolve) => setTimeout(resolve, 4000));
      // The offline case: an error status without the contract body is read as a connection error (client.ts)
      if (name === 'offline') return { status: 400 };
      const answer = scenario(name === 'slow' ? 'active' : name);
      if ('code' in answer) return { status: answer.status, body: { code: answer.code } };
      return { status: 200, body: answer };
    },
  },
]);
