import type {
  MyPlan,
  MyPlanAnswer,
  PastPlanSummary,
  PlanDay,
  PlanExercise,
  PlanStatus,
  PlanWeek,
  ReassessmentOutcome,
  ReassessmentResult,
  ReassessmentStatus,
  WeekSummary,
} from '../reassessment.ts';
import type { PainRegion } from '../survey.ts';
import { registerMocks, type MockResponse } from './registry.ts';

// Mocks of PL-5 "Planım" and PL-6 "Plan askıda" (docs/api/reassessment.md). Two dev switches, remembered in
// localStorage, set on any page address:
//
//   ?mockPlan=<scenario>      what the server knows (default `active`)
//     active             PL-5a   active plan, 3rd week, today 7 April, no past plan
//     locked             PL-5d   13 April, "Boyun yana esnetme" locked in the 4th week (K-17)
//     suspended          PL-5b / PL-6a   suspended, survey not updated
//     suspended-updated  PL-6b   suspended, survey updated: "Yeniden değerlendir" shows
//     under-review       PL-5 under review, PL-6c; after 3 looks the plan is active again
//     pending            PL-5c   waiting for approval
//     history            PL-5e / PL-5f   no open plan, two past plans (completed, terminated), 19 April
//     none               PL-5g   no plan yet, survey saved
//     no-survey          PL-5g   no survey either
//     error              GE-1c   every call answers 500
//     offline            GE-1b   every call fails like a lost connection
//     loading            PL-5h   every call answers after 6 seconds (the skeleton shows after 1 second)
//
//   ?mockReassess=<result>    what "Yeniden değerlendir" answers (default `resumed`; scenario `suspended-updated`)
//     resumed        PL-6d   plan active again, one exercise reduced
//     completed      the plan is completed at once (K-14, K-15)
//     no-exercises   "Planınızda egzersiz kalmadı"
//     risky          PL-6e   K-4 risky, with the answers that led to it
//     unassessable   K-4 unassessable, no reasons
//     failed         PL-6f   500 ERR_RULE_NOT_FOUND, the plan stays suspended
//     db             PL-6f   503 ERR_DB_CONNECTION
//     invalid        409 ERR_INVALID_STATE ("Planınızın durumu değişti.")
//
// Changing a switch: add it to an address (`/plan?mockPlan=locked`) and reload; the state of the page load (a
// reassessment that ran) is forgotten on reload.
export const MOCK_PLAN_KEY = 'fizyoplan.mockPlan';
export const MOCK_REASSESS_KEY = 'fizyoplan.mockReassess';

const SCENARIOS = [
  'active',
  'locked',
  'suspended',
  'suspended-updated',
  'under-review',
  'pending',
  'history',
  'none',
  'no-survey',
  'error',
  'offline',
  'loading',
] as const;
type Scenario = (typeof SCENARIOS)[number];

const RESULTS = ['resumed', 'completed', 'no-exercises', 'risky', 'unassessable', 'failed', 'db', 'invalid'] as const;
type ResultKind = (typeof RESULTS)[number];

function readSwitch<T extends string>(param: string, key: string, allowed: readonly T[], fallback: T): T {
  const fromQuery = new URLSearchParams(window.location.search).get(param);
  if (fromQuery !== null && (allowed as readonly string[]).includes(fromQuery)) {
    window.localStorage.setItem(key, fromQuery);
    return fromQuery as T;
  }
  const stored = window.localStorage.getItem(key);
  return stored !== null && (allowed as readonly string[]).includes(stored) ? (stored as T) : fallback;
}

// ---- plan data ------------------------------------------------------------------------------------------------

interface ExerciseSpec {
  exerciseId: number;
  name: string;
  region: PainRegion;
  mode: 'reps' | 'timed';
  sets: number;
  reps: number;
  seconds: number;
}

const EXERCISES: readonly ExerciseSpec[] = [
  { exerciseId: 11, name: 'Kedi-deve esnetmesi', region: 'lower_back', mode: 'reps', sets: 2, reps: 10, seconds: 90 },
  { exerciseId: 12, name: 'Köprü kurma', region: 'lower_back', mode: 'reps', sets: 3, reps: 12, seconds: 90 },
  { exerciseId: 13, name: 'Çene içe çekme', region: 'neck', mode: 'timed', sets: 2, reps: 10, seconds: 30 },
  { exerciseId: 14, name: 'Boyun yana esnetme', region: 'neck', mode: 'timed', sets: 2, reps: 10, seconds: 20 },
];

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

interface BuildOptions {
  id: number;
  status: PlanStatus;
  start: string;
  // Today inside or around the plan (decides `currentWeek`); null for a finished plan
  today: string | null;
  isDone: (date: string, exercise: number, dayIndex: number) => boolean;
  // The exercise index that is locked from this date on (K-17)
  lockedFrom?: { date: string; exercise: number };
  // A reduced dose from a date on (after a reassessment)
  reduced?: { date: string; exercise: number; sets: number; reps: number; seconds: number };
  // Feedback of a done row
  feedback?: (date: string, exercise: number) => { pain: number; difficulty: number };
  // The plan is not approved yet: no dates in the plan, the days are a preview
  preview?: boolean;
}

function exerciseRow(spec: ExerciseSpec, index: number, date: string, dayIndex: number, o: BuildOptions): PlanExercise {
  const dose =
    o.reduced && o.reduced.exercise === index && date >= o.reduced.date ? o.reduced : spec;
  const locked = o.lockedFrom ? o.lockedFrom.exercise === index && date >= o.lockedFrom.date : false;
  const done = !locked && o.isDone(date, index, dayIndex);
  return {
    id: o.id * 1000 + dayIndex * 10 + index,
    exerciseId: spec.exerciseId,
    name: spec.name,
    region: spec.region,
    difficulty: 'easy',
    mode: spec.mode,
    sets: dose.sets,
    reps: spec.mode === 'reps' ? dose.reps : null,
    durationSeconds: spec.mode === 'timed' ? dose.seconds : null,
    done,
    locked,
    feedback: done ? (o.feedback?.(date, index) ?? { pain: 2, difficulty: 3 }) : null,
  };
}

function buildPlan(o: BuildOptions): MyPlan {
  const weeks: PlanWeek[] = [];
  for (let w = 0; w < 4; w += 1) {
    const days: PlanDay[] = [];
    for (let d = 0; d < 7; d += 1) {
      const dayIndex = w * 7 + d;
      const date = addDays(o.start, dayIndex);
      // Friday and Sunday are rest days (K-10)
      const rest = d === 4 || d === 6;
      days.push({
        day: d + 1,
        date,
        exercises: rest ? [] : EXERCISES.map((spec, index) => exerciseRow(spec, index, date, dayIndex, o)),
      });
    }
    weeks.push({ week: w + 1, days });
  }

  const summaries: WeekSummary[] = weeks.map((week) => {
    const rows = week.days.flatMap((day) => day.exercises).filter((exercise) => !exercise.locked);
    const doneCount = rows.filter((exercise) => exercise.done).length;
    return {
      week: week.week,
      startDate: week.days[0].date,
      endDate: week.days[6].date,
      doneCount,
      totalCount: rows.length,
      percent: rows.length === 0 ? 0 : Math.round((doneCount / rows.length) * 100),
    };
  });
  const doneCount = summaries.reduce((sum, week) => sum + week.doneCount, 0);
  const totalCount = summaries.reduce((sum, week) => sum + week.totalCount, 0);

  let currentWeek: number | null = null;
  let currentWeekDay: number | null = null;
  if (o.today !== null) {
    const offset = Math.round((Date.parse(o.today) - Date.parse(o.start)) / 86_400_000);
    if (offset >= 0 && offset < 28) {
      currentWeek = Math.floor(offset / 7) + 1;
      currentWeekDay = (offset % 7) + 1;
    }
  }

  return {
    id: o.id,
    status: o.status,
    createdAt: `${o.start}T06:50:00.000Z`,
    startDate: o.preview ? null : o.start,
    endDate: o.preview ? null : addDays(o.start, 27),
    weeks,
    currentWeek,
    currentWeekDay,
    weekSummaries: summaries,
    doneCount,
    totalCount,
    percent: totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100),
  };
}

const START = '2027-03-22';

// PL-5a: 7 April, the 3rd week; Tuesday's "Çene içe çekme" was not done
function activePlan(status: PlanStatus = 'active', extra: Partial<BuildOptions> = {}): MyPlan {
  const today = '2027-04-07';
  return buildPlan({
    id: 7,
    status,
    start: START,
    today,
    isDone: (date, exercise) => (date < today ? !(date === '2027-04-06' && exercise === 2) : date === today && exercise === 0),
    ...extra,
  });
}

// PL-5b: Köprü kurma was done today with pain 7
function suspendedPlan(status: PlanStatus): MyPlan {
  const today = '2027-04-07';
  return activePlan(status, {
    isDone: (date, exercise) => (date < today ? !(date === '2027-04-06' && exercise === 2) : date === today && exercise <= 1),
    feedback: (date, exercise) => (date === today && exercise === 1 ? { pain: 7, difficulty: 4 } : { pain: 2, difficulty: 3 }),
  });
}

// PL-5d: 13 April, the 4th week, "Boyun yana esnetme" locked from the 4th week on
function lockedPlan(): MyPlan {
  const today = '2027-04-13';
  return buildPlan({
    id: 7,
    status: 'active',
    start: START,
    today,
    isDone: (date) => date < today,
    lockedFrom: { date: '2027-04-12', exercise: 3 },
  });
}

// A completed plan (22 March – 18 April): 72 of 80 done; the 4th week is all done (PL-5f)
function completedPlan(): MyPlan {
  const missed = new Set([0, 1, 2, 3, 7, 8, 9, 10]);
  return buildPlan({
    id: 7,
    status: 'completed',
    start: START,
    today: null,
    isDone: (_date, exercise, dayIndex) => !(exercise === 3 && missed.has(dayIndex)),
  });
}

// A plan that ended after approval (K-13 / K-14): only the first days were done
function terminatedPlan(): MyPlan {
  return buildPlan({
    id: 5,
    status: 'terminated',
    start: '2027-01-04',
    today: null,
    isDone: (date) => date < '2027-01-12',
  });
}

function summaryOf(plan: MyPlan): PastPlanSummary {
  return {
    id: plan.id,
    status: plan.status === 'completed' ? 'completed' : 'terminated',
    startDate: plan.startDate ?? '',
    endDate: plan.endDate ?? '',
    doneCount: plan.doneCount,
    totalCount: plan.totalCount,
    percent: plan.percent,
  };
}

// What ran in this page load: a finished "Yeniden değerlendir"
let started: ReassessmentOutcome | null = null;
let startedCompleted = false;
let underReviewLooks = 0;

const SUSPENDED_AT = '2027-04-07T06:45:00.000Z';
const SURVEY_UPDATED_AT = '2027-04-07T07:12:00.000Z';

function myPlanAnswer(scenario: Scenario): MyPlanAnswer {
  const today = '2027-04-07';
  if (started === 'resumed') {
    const plan = startedCompleted
      ? buildPlan({ id: 7, status: 'completed', start: START, today: null, isDone: () => true })
      : activePlan('active', {
          reduced: { date: '2027-04-08', exercise: 1, sets: 2, reps: 8, seconds: 60 },
          isDone: (date, exercise) => (date < today ? !(date === '2027-04-06' && exercise === 2) : date === today && exercise <= 1),
        });
    return startedCompleted
      ? { hasSurvey: true, today, plan: null, pastPlans: [summaryOf(plan)] }
      : { hasSurvey: true, today, plan, pastPlans: [] };
  }
  if (started !== null) {
    const ended = { ...suspendedPlan('terminated') };
    return { hasSurvey: true, today, plan: null, pastPlans: [summaryOf(ended)] };
  }
  switch (scenario) {
    case 'locked':
      return { hasSurvey: true, today: '2027-04-13', plan: lockedPlan(), pastPlans: [] };
    case 'suspended':
    case 'suspended-updated':
      return { hasSurvey: true, today, plan: suspendedPlan('suspended'), pastPlans: [] };
    case 'under-review':
      return {
        hasSurvey: true,
        today,
        plan: underReviewLooks > 3 ? activePlan() : suspendedPlan('under_review'),
        pastPlans: [],
      };
    case 'pending': {
      const plan = buildPlan({ id: 7, status: 'pending_approval', start: '2027-03-22', today: null, isDone: () => false, preview: true });
      return { hasSurvey: true, today: '2027-03-22', plan, pastPlans: [] };
    }
    case 'history':
      return {
        hasSurvey: true,
        today: '2027-04-19',
        plan: null,
        pastPlans: [summaryOf(completedPlan()), summaryOf(terminatedPlan())],
      };
    case 'none':
      return { hasSurvey: true, today: '2027-03-22', plan: null, pastPlans: [] };
    case 'no-survey':
      return { hasSurvey: false, today: '2027-03-22', plan: null, pastPlans: [] };
    default:
      return { hasSurvey: true, today, plan: activePlan(), pastPlans: [] };
  }
}

function statusAnswer(scenario: Scenario): ReassessmentStatus {
  const none: ReassessmentStatus = { plan: null, suspension: null, surveyUpdatedAt: null, canReassess: false };
  const planInfo = (status: PlanStatus) => ({ id: 7, status, startDate: START, endDate: addDays(START, 27) });
  const bridge = EXERCISES[1];
  const suspension = {
    suspendedAt: SUSPENDED_AT,
    planExerciseId: 7 * 1000 + 16 * 10 + 1,
    exerciseName: bridge.name,
    reasons: [{ measure: 'pain' as const, value: 7, threshold: 7 }],
  };
  if (started === 'resumed') return { ...none, plan: planInfo(startedCompleted ? 'completed' : 'active') };
  if (started !== null) return { ...none, plan: planInfo('terminated') };
  switch (scenario) {
    case 'suspended':
      return { plan: planInfo('suspended'), suspension, surveyUpdatedAt: null, canReassess: false };
    case 'suspended-updated':
      return { plan: planInfo('suspended'), suspension, surveyUpdatedAt: SURVEY_UPDATED_AT, canReassess: true };
    case 'under-review':
      underReviewLooks += 1;
      return underReviewLooks > 3
        ? { ...none, plan: planInfo('active') }
        : { plan: planInfo('under_review'), suspension, surveyUpdatedAt: SURVEY_UPDATED_AT, canReassess: false };
    case 'active':
    case 'locked':
      return { ...none, plan: planInfo('active') };
    case 'pending':
      return { ...none, plan: { id: 7, status: 'pending_approval', startDate: null, endDate: null } };
    default:
      return none;
  }
}

function startAnswer(kind: ResultKind): MockResponse {
  const bridge = EXERCISES[1];
  const reduced = {
    planExerciseId: 7 * 1000 + 16 * 10 + 1,
    exerciseName: bridge.name,
    mode: bridge.mode,
    action: 'reduced' as const,
    before: { sets: 3, reps: 12, durationSeconds: null },
    after: { sets: 2, reps: 8, durationSeconds: null },
    remainingDays: 7,
  };
  const info = (status: PlanStatus) => ({ id: 7, status, startDate: START, endDate: addDays(START, 27) });
  const ok = (outcome: ReassessmentOutcome, body: Omit<ReassessmentResult, 'outcome'>): MockResponse => {
    started = outcome;
    return { status: 200, body: { outcome, ...body } satisfies ReassessmentResult };
  };
  switch (kind) {
    case 'completed':
      startedCompleted = true;
      return ok('resumed', { plan: info('completed'), changes: [], reasons: [] });
    case 'no-exercises':
      return ok('terminated_no_exercises', {
        plan: info('terminated'),
        changes: [{ ...reduced, action: 'removed', after: null }],
        reasons: [],
      });
    case 'risky':
      return ok('terminated_risky', {
        plan: info('terminated'),
        changes: [],
        reasons: [{ kind: 'red_flag', key: 'night_pain', label: 'Geceleri geçmeyen ağrı' }],
      });
    case 'unassessable':
      return ok('terminated_unassessable', { plan: info('terminated'), changes: [], reasons: [] });
    case 'failed':
      return { status: 500, body: { code: 'ERR_RULE_NOT_FOUND' } };
    case 'db':
      return { status: 503, body: { code: 'ERR_DB_CONNECTION' } };
    case 'invalid':
      return { status: 409, body: { code: 'ERR_INVALID_STATE' } };
    default:
      return ok('resumed', { plan: info('active'), changes: [reduced], reasons: [] });
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// error / offline / loading answer for every call of the area; undefined = the scenario answers normally
async function failure(scenario: Scenario): Promise<MockResponse | undefined> {
  if (scenario === 'error') return { status: 500, body: { code: 'ERR_INTERNAL' } };
  // An answer outside the contract with a 4xx is a connection error (api/client.ts parseErrorBody)
  if (scenario === 'offline') return { status: 400 };
  if (scenario === 'loading') await sleep(6000);
  return undefined;
}

registerMocks([
  {
    method: 'GET',
    path: '/reassessment/my-plan',
    respond: async () => {
      const scenario = readSwitch('mockPlan', MOCK_PLAN_KEY, SCENARIOS, 'active');
      return (await failure(scenario)) ?? { status: 200, body: myPlanAnswer(scenario) };
    },
  },
  {
    method: 'GET',
    path: '/reassessment/plans/:planId',
    respond: async ({ params }) => {
      const scenario = readSwitch('mockPlan', MOCK_PLAN_KEY, SCENARIOS, 'active');
      const failed = await failure(scenario);
      if (failed) return failed;
      const planId = Number(params.planId);
      if (!Number.isInteger(planId) || planId <= 0) return { status: 400, body: { code: 'ERR_INVALID_INPUT' } };
      if (planId === 7) return { status: 200, body: { plan: completedPlan() } };
      if (planId === 5) return { status: 200, body: { plan: terminatedPlan() } };
      return { status: 403, body: { code: 'ERR_FORBIDDEN' } };
    },
  },
  {
    method: 'GET',
    path: '/reassessment/status',
    respond: async () => {
      const scenario = readSwitch('mockPlan', MOCK_PLAN_KEY, SCENARIOS, 'active');
      return (await failure(scenario)) ?? { status: 200, body: statusAnswer(scenario) };
    },
  },
  {
    method: 'POST',
    path: '/reassessment/start',
    // PL-6c: long enough to see the waiting block
    delayMs: 2500,
    respond: () => {
      const scenario = readSwitch('mockPlan', MOCK_PLAN_KEY, SCENARIOS, 'active');
      // Like the server: only a suspended plan whose survey was updated may be reassessed (K-14)
      if (scenario !== 'suspended-updated' || started !== null) return { status: 409, body: { code: 'ERR_INVALID_STATE' } };
      return startAnswer(readSwitch('mockReassess', MOCK_REASSESS_KEY, RESULTS, 'resumed'));
    },
  },
]);
