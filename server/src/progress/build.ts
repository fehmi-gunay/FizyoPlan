import { addDays } from '../domain/clinical/index.js';
import type { GetProgressResponse } from './contract.js';

// Pure builder of the numbers of GET /api/progress (KAPSAM § 4.5 K-12, K-17, § 4.7 K-20): no database, no clock.
// "Today" is a parameter (Europe/Istanbul calendar day, K-10).

type PlanState = Extract<GetProgressResponse, { state: 'plan' }>;

export interface ProgressPlanInput {
  id: number;
  status: PlanState['plan']['status'];
  startDate: string;
  endDate: string;
}

export interface ProgressExerciseInput {
  planExerciseId: number;
  /** Plan week 1-4 and day 1-7 */
  week: number;
  day: number;
  /** K-17: locked exercises stay out of every counter */
  locked: boolean;
}

/** Pain and difficulty of every done exercise, by PlanExercise id. */
export type ProgressMarks = ReadonlyMap<number, { pain: number; difficulty: number }>;

const percentOf = (done: number, total: number): number => (total === 0 ? 0 : Math.round((done / total) * 100));

/** Daily averages: one decimal, rounded on the server (integers only, so the ratio is computed before the division). */
const oneDecimal = (sum: number, count: number): number => Math.round((sum * 10) / count) / 10;

const dayIndex = (exercise: { week: number; day: number }): number => (exercise.week - 1) * 7 + exercise.day - 1;

export function buildProgress(
  plan: ProgressPlanInput,
  exercises: readonly ProgressExerciseInput[],
  marks: ProgressMarks,
  today: string,
  thresholds: PlanState['thresholds'],
): PlanState {
  // A plan that is over (finished by status or by its end date) has every item "planned" (K-20)
  const finished = plan.status === 'completed' || plan.status === 'terminated' || today > plan.endDate;
  const dateOf = (exercise: ProgressExerciseInput): string => addDays(plan.startDate, dayIndex(exercise));
  const counted = exercises.filter((exercise) => !exercise.locked);
  const isDone = (exercise: ProgressExerciseInput): boolean => marks.has(exercise.planExerciseId);

  const doneCount = counted.filter(isDone).length;
  const plannedUntilToday = finished ? counted.length : counted.filter((exercise) => dateOf(exercise) <= today).length;

  // One point per plan day with at least one mark; locked exercises that were marked before the lock still carry data
  const perDay = new Map<string, { pain: number; difficulty: number; count: number }>();
  for (const exercise of exercises) {
    const mark = marks.get(exercise.planExerciseId);
    if (!mark) continue;
    const date = dateOf(exercise);
    const entry = perDay.get(date) ?? { pain: 0, difficulty: 0, count: 0 };
    entry.pain += mark.pain;
    entry.difficulty += mark.difficulty;
    entry.count += 1;
    perDay.set(date, entry);
  }
  const series = [...perDay.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([date, entry]) => ({ date, pain: oneDecimal(entry.pain, entry.count), difficulty: oneDecimal(entry.difficulty, entry.count) }));

  const weeks = [1, 2, 3, 4].map((week) => {
    const startDate = addDays(plan.startDate, (week - 1) * 7);
    const endDate = addDays(startDate, 6);
    const inWeek = counted.filter((exercise) => exercise.week === week);
    const weekDone = inWeek.filter(isDone).length;
    // A finished plan has only past weeks, even when it ended before its end date
    const state: 'current' | 'past' | 'upcoming' = finished || today > endDate ? 'past' : today < startDate ? 'upcoming' : 'current';
    return { week, startDate, endDate, state, doneCount: weekDone, totalCount: inWeek.length, percent: percentOf(weekDone, inWeek.length) };
  });
  const current = weeks.find((week) => week.state === 'current');
  const currentWeekDay = current ? daysBetween(current.startDate, today) + 1 : null;

  return {
    state: 'plan',
    today,
    plan: { ...plan, currentWeek: current?.week ?? null, currentWeekDay },
    summary: {
      percent: percentOf(doneCount, counted.length),
      doneCount,
      totalCount: counted.length,
      plannedUntilTodayCount: plannedUntilToday,
      exerciseDayCount: series.length,
    },
    weeks,
    series,
    thresholds,
  };
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}
