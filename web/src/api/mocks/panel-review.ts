import type {
  DecisionEntry,
  DecisionValue,
  PlanDay,
  PlanItem,
  PlanListItem,
  PlanRegion,
  PlanReview,
  PlanStatus,
  PlanWeek,
} from '../panel-review.ts';
import { MOCK_ROLE_KEY } from './auth.ts';
import { registerMocks, type MockResponse } from './registry.ts';

// Mocks of the "panel-review" area (XP-1, XP-2): docs/api/panel-review.md. 37 plans, ids 21–57, user codes K-0021…K-0057,
// 6 unreviewed (57, 55, 52, 50, 46, 42), 3 "Uygun değil" (48, 45, 39); dates are relative to today so every plan has a
// believable week. Open the pages with `?mockRole=expert` or `?mockRole=admin` (an admin cannot decide).
//
// How to reach every state (type into the search box on XP-1, or add the flag to the address):
//   loading            XP-1: search "yavas" (4 s)  · XP-2: /panel/planlar/997 (4 s)
//   empty (XP-1c)      search "K-0100" with "İncelenmedi" chosen
//   no plans (XP-1d)   add `?mockEmpty=1` to the address
//   all reviewed (1e)  add `?mockAllReviewed=1` to the address
//   connection error   XP-1: search "baglanti"  · XP-2: /panel/planlar/996
//   server error       XP-1: search "sunucu"    · XP-2: /panel/planlar/998 · saving a decision whose note is "hata"
//   not found (404)    XP-2: /panel/planlar/999
//   XP-2 states        42 active (empty decision card, one locked row) · 55 suspended · 57 awaiting approval ·
//                      48 decided by another expert · 36 completed
//   admin view         `?mockRole=admin` (no decision form; 403 on saving)

const DAY_MS = 86_400_000;
const FIRST_ID = 21;
const LAST_ID = 57;
const UNREVIEWED = new Set([57, 55, 52, 50, 46, 42]);
const NOT_SUITABLE = new Set([48, 45, 39]);
const REGIONS: readonly PlanRegion[] = ['lower_back', 'neck', 'shoulder', 'knee'];
const EXERCISE_BY_REGION: Record<PlanRegion, { id: number; name: string; version: number }> = {
  lower_back: { id: 12, name: 'Köprü kurma', version: 2 },
  neck: { id: 27, name: 'Boyun döndürme', version: 1 },
  shoulder: { id: 31, name: 'Omuz çevirme', version: 3 },
  knee: { id: 35, name: 'Diz uzatma', version: 1 },
};
const ME = 'Dr. Fzt. Elif Kara';
const OTHER = 'Fzt. Deniz Uçar';

function pageFlag(name: string): boolean {
  return new URLSearchParams(window.location.search).get(name) === '1';
}

function role(): string {
  const fromQuery = new URLSearchParams(window.location.search).get('mockRole');
  return fromQuery ?? window.localStorage.getItem(MOCK_ROLE_KEY) ?? 'user';
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function dateOnly(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

// Calendar day in Europe/Istanbul
function todayIstanbul(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
}

function addDays(day: string, count: number): string {
  return dateOnly(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS);
}

function userCode(planId: number): string {
  return `K-${String(planId).padStart(4, '0')}`;
}

function planStatus(planId: number): PlanStatus {
  if (planId === 57) return 'pending_approval';
  if (planId === 55) return 'suspended';
  if (planId === 42) return 'active';
  if (planId <= 29) return planId % 2 === 0 ? 'terminated' : 'completed';
  if (planId >= 54 || planId % 9 === 0) return 'pending_approval';
  if (planId % 8 === 0) return 'suspended';
  if (planId % 11 === 0) return 'under_review';
  return 'active';
}

function planRegions(planId: number): PlanRegion[] {
  if (planId === 42) return ['lower_back', 'neck'];
  if (planId === 55) return ['neck'];
  if (planId === 57) return ['shoulder', 'knee'];
  const first = REGIONS[planId % 4]!;
  return planId % 3 === 0 ? [first, REGIONS[(planId + 1) % 4]!] : [first];
}

// Plan N was created (N - 57) days ago: a higher id is a newer plan
function createdAt(planId: number): string {
  const created = Date.now() - (LAST_ID - planId) * DAY_MS;
  return new Date(created - (created % 60_000)).toISOString();
}

interface StoredDecision {
  mine: boolean;
  displayName: string;
  decision: DecisionValue;
  note: string | null;
  decidedAt: string;
}

const decisions = new Map<number, StoredDecision[]>();
for (let planId = FIRST_ID; planId <= LAST_ID; planId += 1) {
  if (UNREVIEWED.has(planId)) continue;
  const at = Math.min(Date.parse(createdAt(planId)) + 3_600_000, Date.now() - 60_000);
  decisions.set(planId, [
    {
      mine: false,
      displayName: OTHER,
      decision: NOT_SUITABLE.has(planId) ? 'not_suitable' : 'suitable',
      note: planId % 5 === 0 ? 'Dozlar kademeli artıyor; bel ve boyun dengeli.' : null,
      decidedAt: new Date(at).toISOString(),
    },
  ]);
}

function newestFirst(list: readonly StoredDecision[]): StoredDecision[] {
  return [...list].sort((a, b) => Date.parse(b.decidedAt) - Date.parse(a.decidedAt));
}

function latestDecision(planId: number): PlanListItem['latestDecision'] {
  const newest = newestFirst(decisions.get(planId) ?? [])[0];
  if (newest) return { decision: newest.decision, decidedAt: newest.decidedAt };
  if (pageFlag('mockAllReviewed')) return { decision: 'suitable', decidedAt: new Date().toISOString() };
  return null;
}

function toEntries(planId: number): DecisionEntry[] {
  const isExpert = role() === 'expert';
  return newestFirst(decisions.get(planId) ?? []).map((stored) => ({
    decision: stored.decision,
    note: stored.note,
    decidedAt: stored.decidedAt,
    expert: { displayName: stored.displayName },
    mine: isExpert && stored.mine,
  }));
}

function buildWeeks(planId: number, status: PlanStatus, start: string | null): PlanWeek[] {
  const today = todayIstanbul();
  const regions = planRegions(planId);
  let counter = planId * 1000;
  let item = 0;
  return [1, 2, 3, 4].map((week) => ({
    week,
    days: Array.from({ length: 7 }, (_unused, index): PlanDay => {
      const day = index + 1;
      const offset = (week - 1) * 7 + index;
      const date = start ? addDays(start, offset) : null;
      if (index !== 0 && index !== 2 && index !== 4) return { day, date, items: [] };
      counter += 1;
      const region = regions[item % regions.length]!;
      item += 1;
      const exercise = status === 'suspended' && offset === 2 ? { id: 29, name: 'Boyun yana esnetme', version: 1 } : EXERCISE_BY_REGION[region];
      const past = date !== null && date < today;
      const isToday = date === today;
      // A suspended plan stopped at its third day; nothing after it was done
      const stoppedAt = status === 'suspended' ? 2 : Infinity;
      const suspending = status === 'suspended' && offset === 2;
      const done = (past || (isToday && suspending)) && offset <= stoppedAt && offset % 9 !== 8;
      const base: PlanItem = {
        planExerciseId: counter,
        exercise,
        sets: 2,
        reps: 10,
        durationSeconds: null,
        locked: planId === 42 && week === 4 && index === 4,
        done: false,
        markedAt: null,
        pain: null,
        difficulty: null,
        note: null,
      };
      if (!done) return { day, date, items: [base] };
      const note =
        suspending
          ? 'Sağa eğilince boynumda keskin bir ağrı oldu.'
          : planId === 42 && week === 2 && index === 2
            ? 'Son setlerde belimde hafif çekilme oldu.'
            : planId % 4 === 0 && offset % 5 === 0
              ? 'Biraz yorucuydu ama yaptım.'
              : null;
      return {
        day,
        date,
        items: [
          {
            ...base,
            done: true,
            markedAt: `${date}T16:10:00.000Z`,
            pain: suspending ? 8 : 2,
            difficulty: suspending ? 5 : 3,
            note,
          },
        ],
      };
    }),
  }));
}

function progressOf(weeks: readonly PlanWeek[]): { done: number; total: number; percent: number } {
  const items = weeks.flatMap((w) => w.days.flatMap((d) => d.items)).filter((i) => !i.locked);
  // "Planned" items are the ones whose day has come (K-20)
  const today = todayIstanbul();
  const due = weeks
    .flatMap((w) => w.days)
    .filter((d) => d.date !== null && d.date <= today)
    .flatMap((d) => d.items)
    .filter((i) => !i.locked);
  const total = due.length === 0 ? items.length : due.length;
  const done = items.filter((i) => i.done).length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

function buildPlan(planId: number): PlanReview {
  const status = planStatus(planId);
  const created = createdAt(planId);
  const pending = status === 'pending_approval';
  // Approved the day it was created
  const start = pending ? null : created.slice(0, 10);
  const weeks = buildWeeks(planId, status, start);
  const marked = weeks
    .flatMap((w) => w.days.flatMap((d) => d.items))
    .map((i) => i.markedAt)
    .filter((m): m is string => m !== null)
    .sort();
  const regions = planRegions(planId);
  return {
    planId,
    userCode: userCode(planId),
    status,
    regions,
    createdAt: created,
    startDate: start,
    endDate: start ? addDays(start, 27) : null,
    progress: pending ? null : progressOf(weeks),
    lastMarkedAt: marked.length > 0 ? (marked[marked.length - 1] ?? null) : null,
    suspension:
      status === 'suspended' && start
        ? {
            day: addDays(start, 2),
            exerciseName: 'Boyun yana esnetme',
            pain: 8,
            difficulty: 5,
            painThreshold: 7,
            difficultyThreshold: 9,
          }
        : null,
    weeks,
    survey: {
      savedAt: new Date(Date.parse(created) - 600_000).toISOString(),
      age: 30 + ((planId * 7) % 40),
      heightCm: 150 + (planId % 30),
      weightKg: 55 + (planId % 35),
      activityLevel: (['low', 'medium', 'high'] as const)[planId % 3]!,
      painRegions: regions,
      chronicConditions: planId % 5 === 0 || planId === 57 ? [{ key: 'osteoporosis', label: 'Kemik erimesi (osteoporoz)' }] : [],
      redFlags: [],
      recentSurgery: planId % 13 === 0,
      traumaHistory: false,
    },
    decisions: toEntries(planId),
  };
}

function deny(): MockResponse | null {
  const current = role();
  if (current === 'expert' || current === 'admin') return null;
  return { status: 403, body: { code: 'ERR_FORBIDDEN' } };
}

function listAll(): PlanListItem[] {
  if (pageFlag('mockEmpty')) return [];
  const all: PlanListItem[] = [];
  for (let planId = FIRST_ID; planId <= LAST_ID; planId += 1) {
    const plan = buildPlan(planId);
    all.push({
      planId,
      userCode: plan.userCode,
      regions: plan.regions,
      status: plan.status,
      createdAt: plan.createdAt,
      progress: plan.progress,
      latestDecision: latestDecision(planId),
    });
  }
  return all;
}

registerMocks([
  {
    method: 'GET',
    path: '/panel/plans',
    respond: async (request) => {
      const denied = deny();
      if (denied) return denied;
      const q = (request.query.get('q') ?? '').trim();
      if (q.toLowerCase() === 'yavas') await delay(4000);
      if (q.toLowerCase() === 'sunucu') return { status: 500, body: { code: 'ERR_INTERNAL' } };
      // A body outside the error contract with a 4xx status is what the client reads as "no connection"
      if (q.toLowerCase() === 'baglanti') return { status: 400 };

      const region = request.query.get('region') ?? '';
      const status = request.query.get('status') ?? '';
      const review = request.query.get('review') ?? 'all';
      const sort = request.query.get('sort') === 'userCode' ? 'userCode' : 'createdAt';
      const order = request.query.get('order') === 'asc' ? 'asc' : 'desc';
      const page = Math.max(1, Number(request.query.get('page') ?? '1') || 1);
      const pageSize = Math.min(50, Math.max(1, Number(request.query.get('pageSize') ?? '20') || 20));

      const all = listAll();
      const digits = q.replace(/\D/g, '');
      const matches = all.filter((plan) => {
        if (q !== '') {
          if (digits === '' || !plan.userCode.slice(2).includes(digits)) return false;
          if (digits.length >= 4 && plan.userCode.slice(2) !== digits.padStart(4, '0')) return false;
        }
        if (region !== '' && !plan.regions.includes(region as PlanRegion)) return false;
        if (status !== '' && plan.status !== status) return false;
        if (review === 'unreviewed') return plan.latestDecision === null;
        if (review === 'suitable' || review === 'not_suitable') return plan.latestDecision?.decision === review;
        return true;
      });
      matches.sort((a, b) => {
        const compare = sort === 'userCode' ? a.userCode.localeCompare(b.userCode) : Date.parse(a.createdAt) - Date.parse(b.createdAt);
        return order === 'asc' ? compare : -compare;
      });
      return {
        status: 200,
        body: {
          items: matches.slice((page - 1) * pageSize, page * pageSize),
          page,
          pageSize,
          total: matches.length,
          summary: {
            total: all.length,
            unreviewed: all.filter((plan) => plan.latestDecision === null).length,
            notSuitable: all.filter((plan) => plan.latestDecision?.decision === 'not_suitable').length,
          },
        },
      };
    },
  },
  {
    method: 'GET',
    path: '/panel/plans/:planId',
    respond: async (request) => {
      const denied = deny();
      if (denied) return denied;
      const planId = Number(request.params.planId);
      if (planId === 999) return { status: 404, body: { code: 'ERR_NOT_FOUND' } };
      if (planId === 998) return { status: 500, body: { code: 'ERR_INTERNAL' } };
      if (planId === 996) return { status: 400 };
      if (planId === 997) {
        await delay(4000);
        return { status: 200, body: buildPlan(42) };
      }
      if (!Number.isInteger(planId) || planId < FIRST_ID || planId > LAST_ID) return { status: 404, body: { code: 'ERR_NOT_FOUND' } };
      return { status: 200, body: buildPlan(planId) };
    },
  },
  {
    method: 'PUT',
    path: '/panel/plans/:planId/decision',
    respond: (request) => {
      if (role() !== 'expert') return { status: 403, body: { code: 'ERR_FORBIDDEN' } };
      const planId = Number(request.params.planId);
      if (!Number.isInteger(planId) || planId < FIRST_ID || planId > LAST_ID) return { status: 404, body: { code: 'ERR_NOT_FOUND' } };
      const body = (request.body ?? {}) as { decision?: string; note?: string };
      if (body.decision !== 'suitable' && body.decision !== 'not_suitable') {
        return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields: { decision: 'required' } } };
      }
      const note = (body.note ?? '').trim();
      if (note.length > 500) return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields: { note: 'too_big' } } };
      if (note === 'hata') return { status: 500, body: { code: 'ERR_INTERNAL' } };
      const others = (decisions.get(planId) ?? []).filter((stored) => !stored.mine);
      decisions.set(planId, [
        ...others,
        { mine: true, displayName: ME, decision: body.decision, note: note === '' ? null : note, decidedAt: new Date().toISOString() },
      ]);
      return { status: 200, body: { decisions: toEntries(planId) } };
    },
  },
]);
