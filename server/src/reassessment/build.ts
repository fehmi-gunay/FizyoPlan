import type { PlanDetail, WeekSummary } from '../plan/contract.js';
import type { PlanExercise } from '../domain/clinical/index.js';
import type { StartReassessmentResponse } from './contract.js';

// Pure builders of the reassessment area (no database, no clock): "today" is a parameter.

function percentOf(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

/** PL-5 numbers of a plan. K-17: a locked exercise is left out of every counter. */
export function toMyPlan(detail: PlanDetail, today: string | null) {
  const weekSummaries: WeekSummary[] = detail.weeks.map((week) => {
    const counted = week.days.flatMap((day) => day.exercises).filter((exercise) => !exercise.locked);
    const doneCount = counted.filter((exercise) => exercise.done).length;
    return {
      week: week.week,
      startDate: week.days[0]!.date,
      endDate: week.days[6]!.date,
      doneCount,
      totalCount: counted.length,
      percent: percentOf(doneCount, counted.length),
    };
  });
  const doneCount = weekSummaries.reduce((sum, week) => sum + week.doneCount, 0);
  const totalCount = weekSummaries.reduce((sum, week) => sum + week.totalCount, 0);

  // A pending plan has only preview dates, so it has no "current" day
  let currentWeek: number | null = null;
  let currentWeekDay: number | null = null;
  if (today !== null && detail.startDate !== null) {
    for (const week of detail.weeks) {
      for (const day of week.days) {
        if (day.date === today) {
          currentWeek = week.week;
          currentWeekDay = day.day;
        }
      }
    }
  }
  return { ...detail, currentWeek, currentWeekDay, weekSummaries, doneCount, totalCount, percent: percentOf(doneCount, totalCount) };
}

export function percentage(done: number, total: number): number {
  return percentOf(done, total);
}

type Change = StartReassessmentResponse['changes'][number];
type Dose = Change['before'];

const doseOf = (row: { sets: number; reps: number | null; durationSeconds: number | null }): Dose => ({
  sets: row.sets,
  reps: row.reps,
  durationSeconds: row.durationSeconds,
});

export interface ChangeLookup {
  nameOf: (exerciseId: number, version: number) => string;
  modeOf: (exerciseId: number, version: number) => 'reps' | 'timed';
}

/**
 * What K-14 changed, one item per exercise and kind of change: rows of the same exercise with the same before / after
 * dose are one item, `remainingDays` counts the rows (days) it covers, `planExerciseId` is the first of them.
 */
export function buildChanges(
  planExercises: readonly PlanExercise[],
  updated: readonly PlanExercise[],
  removedIds: readonly number[],
  lookup: ChangeLookup,
): Change[] {
  const byId = new Map(planExercises.map((row) => [row.id, row]));
  const groups = new Map<string, Change>();
  const add = (before: PlanExercise, action: Change['action'], after: Dose | null) => {
    const key = JSON.stringify([before.exerciseId, before.exerciseVersion, action, doseOf(before), after]);
    const found = groups.get(key);
    if (found) {
      found.remainingDays += 1;
      return;
    }
    groups.set(key, {
      planExerciseId: before.id,
      exerciseName: lookup.nameOf(before.exerciseId, before.exerciseVersion),
      mode: lookup.modeOf(before.exerciseId, before.exerciseVersion),
      action,
      before: doseOf(before),
      after,
      remainingDays: 1,
    });
  };
  const ordered = [
    ...updated.map((row) => ({ id: row.id, after: doseOf(row) })),
    ...removedIds.map((id) => ({ id, after: null as Dose | null })),
  ].sort((a, b) => a.id - b.id);
  for (const entry of ordered) {
    const before = byId.get(entry.id);
    if (before) add(before, entry.after === null ? 'removed' : 'reduced', entry.after);
  }
  return [...groups.values()];
}
