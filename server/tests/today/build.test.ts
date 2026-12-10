import { describe, expect, it } from 'vitest';
import type { PlanDetail } from '../../src/plan/contract.js';
import { buildActive, buildSuspendedWeek, buildSummary } from '../../src/today/build.js';
import { addDays } from '../../src/domain/clinical/index.js';

// The pure part of GET /api/today: week strip, counters, locked exercises (K-10, K-17). Done marks are passed in because
// the progress records arrive with İP-23a.

let nextId = 1;
/** A plan starting on `startDate`; `layout(week, day)` gives the exercises of that day as `locked` flags. */
function planOf(startDate: string, layout: (week: number, day: number) => boolean[]): PlanDetail {
  return {
    id: 1,
    status: 'active',
    createdAt: '2027-01-01T00:00:00.000Z',
    startDate,
    endDate: addDays(startDate, 27),
    weeks: [1, 2, 3, 4].map((week) => ({
      week,
      days: [1, 2, 3, 4, 5, 6, 7].map((day) => ({
        day,
        date: addDays(startDate, (week - 1) * 7 + day - 1),
        exercises: layout(week, day).map((locked) => ({
          id: nextId++,
          exerciseId: 1,
          name: 'E',
          region: 'neck' as const,
          difficulty: 'easy' as const,
          mode: 'reps' as const,
          sets: 1,
          reps: 5,
          durationSeconds: 30,
          done: false,
          locked,
          feedback: null,
        })),
      })),
    })),
  };
}

const fb = { pain: 2, difficulty: 3 };
const idsOn = (plan: PlanDetail, date: string) =>
  plan.weeks.flatMap((w) => w.days).find((d) => d.date === date)!.exercises.map((e) => e.id);

describe('buildActive', () => {
  it('runs the week strip from the approval day across a month boundary', () => {
    const plan = planOf('2027-03-28', () => [false, false]);
    const view = buildActive(plan, new Map(), '2027-04-02')!;
    expect(view.week).toBe(1);
    expect(view.day).toBe(6);
    expect(view.thisWeek.days.map((d) => d.date)).toEqual([
      '2027-03-28', '2027-03-29', '2027-03-30', '2027-03-31', '2027-04-01', '2027-04-02', '2027-04-03',
    ]);
    expect(view.thisWeek.days.filter((d) => d.isToday).map((d) => d.date)).toEqual(['2027-04-02']);
    expect(view.thisWeek.startDate).toBe('2027-03-28');
    expect(view.thisWeek.endDate).toBe('2027-04-03');
  });

  it('week 2 starts on plan day 8, not on a Monday', () => {
    const plan = planOf('2027-03-28', () => [false]);
    const view = buildActive(plan, new Map(), '2027-04-04')!;
    expect(view.week).toBe(2);
    expect(view.day).toBe(8);
    expect(view.thisWeek.startDate).toBe('2027-04-04');
    expect(view.tomorrowExerciseCount).toBe(1);
  });

  it('leaves locked exercises out of every counter but still lists them after pending ones', () => {
    const plan = planOf('2027-03-22', (_w, d) => (d === 3 ? [false, true, false] : [false]));
    const [a, locked, c] = idsOn(plan, '2027-03-24') as [number, number, number];
    const view = buildActive(plan, new Map([[a, fb]]), '2027-03-24')!;
    expect(view.totalCount).toBe(2);
    expect(view.doneCount).toBe(1);
    expect(view.exercises.map((e) => e.id)).toEqual([c, locked, a]); // pending, locked, done last
    expect(view.nextPlanExerciseId).toBe(c);
    const strip = view.thisWeek.days.find((d) => d.isToday)!;
    expect(strip).toMatchObject({ total: 2, done: 1 });
    expect(view.thisWeek.totalCount).toBe(6 + 2); // six other days with one each, today two
    expect(view.thisWeek.doneCount).toBe(1);
    expect(view.thisWeek.percent).toBe(13);
  });

  it('missedThisWeek: past days of this week, newest day first, not done, not locked', () => {
    const plan = planOf('2027-03-22', (_w, d) => (d === 2 ? [false, true] : [false]));
    const day1 = idsOn(plan, '2027-03-22');
    const day2 = idsOn(plan, '2027-03-23');
    const view = buildActive(plan, new Map([[day1[0]!, fb]]), '2027-03-24')!;
    expect(view.missedThisWeek.map((e) => e.id)).toEqual([day2[0]]);
    expect(view.missedThisWeek[0]).toMatchObject({ date: '2027-03-23', week: 1, day: 2 });
  });

  it('a rest day has no exercises and nextPlanExerciseId null; the last day has no tomorrow', () => {
    const plan = planOf('2027-03-22', (_w, d) => (d === 7 ? [] : [false]));
    const rest = buildActive(plan, new Map(), '2027-03-28')!;
    expect(rest.isRestDay).toBe(true);
    expect(rest.exercises).toEqual([]);
    expect(rest.nextPlanExerciseId).toBeNull();
    expect(rest.thisWeek.days[6]).toMatchObject({ total: 0, done: 0 });
    const last = buildActive(plan, new Map(), '2027-04-18')!;
    expect(last.day).toBe(28);
    expect(last.tomorrowExerciseCount).toBeNull();
  });

  it('nothing left today: nextPlanExerciseId null; percent 0 when the week has no exercise', () => {
    const plan = planOf('2027-03-22', (_w, d) => (d === 1 ? [false] : []));
    const only = idsOn(plan, '2027-03-22')[0]!;
    const view = buildActive(plan, new Map([[only, fb]]), '2027-03-22')!;
    expect(view.nextPlanExerciseId).toBeNull();
    expect(view.doneCount).toBe(1);
    const empty = buildActive(planOf('2027-03-22', () => []), new Map(), '2027-03-22')!;
    expect(empty.thisWeek.percent).toBe(0);
  });

  it('is null when today is outside the plan', () => {
    const plan = planOf('2027-03-22', () => [false]);
    expect(buildActive(plan, new Map(), '2027-04-19')).toBeNull();
  });
});

describe('buildSuspendedWeek and buildSummary', () => {
  it('the suspended card is null after the last plan day', () => {
    const plan = planOf('2027-03-22', () => [false]);
    expect(buildSuspendedWeek(plan, new Map(), '2027-04-19')).toBeNull();
    expect(buildSuspendedWeek(plan, new Map(), '2027-04-18')!.days).toHaveLength(7);
  });

  it('the summary counts all four weeks and leaves locked ones out', () => {
    const plan = planOf('2027-03-22', (w, d) => (w === 1 && d === 1 ? [false, true] : [false]));
    const all = plan.weeks.flatMap((w) => w.days).flatMap((d) => d.exercises).filter((e) => !e.locked);
    const marks = new Map(all.slice(0, 14).map((e) => [e.id, fb] as const));
    expect(buildSummary(plan, marks)).toEqual({ doneCount: 14, totalCount: 28, percent: 50 });
  });
});
