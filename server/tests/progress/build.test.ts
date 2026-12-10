import { describe, expect, it } from 'vitest';
import { buildProgress, type ProgressExerciseInput } from '../../src/progress/build.js';

// Denklem 4 (K-20 "planned" = day has come, locked left out, K-17), week counters, daily averages and rounding.
// Plan: 2027-03-22 (Monday) .. 2027-04-18.

const plan = { id: 1, status: 'active' as const, startDate: '2027-03-22', endDate: '2027-04-18' };
let nextId = 1;
const ex = (week: number, day: number, locked = false): ProgressExerciseInput => ({ planExerciseId: nextId++, week, day, locked });
const mark = (pain: number, difficulty: number) => ({ pain, difficulty });

describe('buildProgress', () => {
  it('counts planned items only for days that have come, locked ones excluded', () => {
    nextId = 1;
    const list = [ex(1, 1), ex(1, 2), ex(1, 3, true), ex(2, 1), ex(4, 7)];
    const marks = new Map([[1, mark(2, 3)]]);
    const view = buildProgress(plan, list, marks, '2027-03-23', null);
    expect(view.summary).toMatchObject({ doneCount: 1, totalCount: 4, plannedUntilTodayCount: 2, percent: 25 });
  });

  it('counts every unlocked item as planned on a finished plan', () => {
    nextId = 1;
    const list = [ex(1, 1), ex(4, 7), ex(4, 6, true)];
    const done = buildProgress({ ...plan, status: 'completed' }, list, new Map(), '2027-03-23', null);
    expect(done.summary.plannedUntilTodayCount).toBe(2);
    const late = buildProgress(plan, list, new Map(), '2027-05-01', null);
    expect(late.summary.plannedUntilTodayCount).toBe(2);
    expect(late.plan).toMatchObject({ currentWeek: null, currentWeekDay: null });
  });

  it('a plan finished before its end date has only past weeks and no current week', () => {
    nextId = 1;
    const list = [ex(1, 1), ex(3, 1)];
    for (const status of ['completed', 'terminated'] as const) {
      const view = buildProgress({ ...plan, status }, list, new Map(), '2027-03-30', null);
      expect(view.weeks.map((w) => w.state)).toEqual(['past', 'past', 'past', 'past']);
      expect(view.plan).toMatchObject({ currentWeek: null, currentWeekDay: null });
    }
  });

  it('does not count a locked item that was done before the lock', () => {
    nextId = 1;
    const list = [ex(1, 1, true), ex(1, 2)];
    const view = buildProgress(plan, list, new Map([[1, mark(1, 1)]]), '2027-03-30', null);
    expect(view.summary).toMatchObject({ doneCount: 0, totalCount: 1, percent: 0 });
  });

  it('builds four weeks with state and done / total', () => {
    nextId = 1;
    const list = [ex(1, 1), ex(1, 2), ex(2, 1), ex(2, 2), ex(3, 1)];
    const marks = new Map([
      [1, mark(1, 1)],
      [3, mark(1, 1)],
      [4, mark(1, 1)],
    ]);
    const view = buildProgress(plan, list, marks, '2027-04-05', null);
    expect(view.weeks.map((w) => w.state)).toEqual(['past', 'past', 'current', 'upcoming']);
    expect(view.weeks[0]).toMatchObject({ week: 1, startDate: '2027-03-22', endDate: '2027-03-28', doneCount: 1, totalCount: 2, percent: 50 });
    expect(view.weeks[1]).toMatchObject({ doneCount: 2, totalCount: 2, percent: 100 });
    expect(view.weeks[3]).toMatchObject({ totalCount: 0, percent: 0 });
    expect(view.plan).toMatchObject({ currentWeek: 3, currentWeekDay: 1 });
  });

  it('averages pain and difficulty per exercise day, one decimal, oldest first', () => {
    nextId = 1;
    const list = [ex(1, 2), ex(1, 2), ex(1, 2), ex(1, 1), ex(1, 3)];
    const marks = new Map([
      [1, mark(4, 5)],
      [2, mark(3, 5)],
      [3, mark(3, 6)], // day 2 average: pain 3.33 -> 3.3, difficulty 5.33 -> 5.3
      [4, mark(0, 10)], // day 1 alone
    ]);
    const view = buildProgress(plan, list, marks, '2027-03-30', null);
    expect(view.series).toEqual([
      { date: '2027-03-22', pain: 0, difficulty: 10 },
      { date: '2027-03-23', pain: 3.3, difficulty: 5.3 },
    ]);
    expect(view.summary.exerciseDayCount).toBe(2);
  });

  it('rounds the daily average to one decimal', () => {
    nextId = 1;
    const list = [ex(1, 1), ex(1, 1), ex(1, 1), ex(1, 1), ex(1, 1), ex(1, 1), ex(1, 1), ex(1, 1)];
    // pain sum 21 / 8 = 2.625 -> 2.6; difficulty sum 5 / 8 = 0.625 -> 0.6
    const painValues = [3, 3, 3, 3, 3, 3, 3, 0];
    const diffValues = [1, 1, 1, 1, 1, 0, 0, 0];
    const marks = new Map(list.map((e, i) => [e.planExerciseId, mark(painValues[i]!, diffValues[i]!)]));
    const view = buildProgress(plan, list, marks, '2027-04-10', null);
    expect(view.series).toEqual([{ date: '2027-03-22', pain: 2.6, difficulty: 0.6 }]);
  });

  it('passes the thresholds through, null when unreadable, and an empty series without marks', () => {
    nextId = 1;
    const view = buildProgress(plan, [ex(1, 1)], new Map(), '2027-03-22', { pain: 7, difficulty: 9 });
    expect(view.thresholds).toEqual({ pain: 7, difficulty: 9 });
    expect(view.series).toEqual([]);
    expect(buildProgress(plan, [], new Map(), '2027-03-22', null).thresholds).toBeNull();
    expect(view.plan).toMatchObject({ currentWeek: 1, currentWeekDay: 1 });
  });
});
