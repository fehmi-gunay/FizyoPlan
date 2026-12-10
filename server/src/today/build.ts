import type { PlanDayExercise, PlanDetail, WeekSummary } from '../plan/contract.js';
import type { GetTodayResponse } from './contract.js';

// Pure view builders of GET /api/today (KAPSAM § 4.5 K-10, K-17): no database, no clock. "Today" is a parameter.

type Active = Extract<GetTodayResponse, { state: 'active' }>;
type Completed = Extract<GetTodayResponse, { state: 'completed' }>;
export type TodayExerciseView = Active['exercises'][number];
export type TodayWeekView = Active['thisWeek'];

/** The feedback of a done exercise, by PlanExercise id. Empty until progress records exist (İP-23a). */
export type DoneMarks = ReadonlyMap<number, { pain: number; difficulty: number }>;

interface FlatDay {
  date: string;
  week: number;
  /** Plan day 1-28 */
  planDay: number;
  exercises: TodayExerciseView[];
}

/** The plan flattened to 28 days in order, with done marks laid over the exercises. */
function flatten(detail: PlanDetail, marks: DoneMarks): FlatDay[] {
  const days: FlatDay[] = [];
  for (const week of detail.weeks) {
    for (const day of week.days) {
      const planDay = (week.week - 1) * 7 + day.day;
      days.push({
        date: day.date,
        week: week.week,
        planDay,
        exercises: day.exercises.map((exercise): TodayExerciseView => {
          const feedback = marks.get(exercise.id) ?? null;
          return { ...exercise, done: feedback !== null, feedback, date: day.date, week: week.week, day: planDay };
        }),
      });
    }
  }
  return days;
}

/** K-17: a locked exercise is left out of every counter. */
function counted(list: readonly PlanDayExercise[]): PlanDayExercise[] {
  return list.filter((exercise) => !exercise.locked);
}

function percentOf(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

function weekSummary(days: readonly FlatDay[], week: number): WeekSummary {
  const inWeek = days.filter((day) => day.week === week);
  const all = inWeek.flatMap((day) => counted(day.exercises));
  const doneCount = all.filter((exercise) => exercise.done).length;
  return {
    week,
    startDate: inWeek[0]!.date,
    endDate: inWeek[6]!.date,
    doneCount,
    totalCount: all.length,
    percent: percentOf(doneCount, all.length),
  };
}

function weekCard(days: readonly FlatDay[], week: number, today: string): TodayWeekView {
  return {
    ...weekSummary(days, week),
    days: days
      .filter((day) => day.week === week)
      .map((day) => {
        const list = counted(day.exercises);
        return { date: day.date, total: list.length, done: list.filter((e) => e.done).length, isToday: day.date === today };
      }),
  };
}

/** The plan day of `today`, or null when today is outside the plan's 28 days. */
function dayOf(days: readonly FlatDay[], today: string): FlatDay | null {
  return days.find((day) => day.date === today) ?? null;
}

/** Display order: pending ones in plan order (the next one first), then locked ones, done ones last. */
function displayOrder(list: readonly TodayExerciseView[]): TodayExerciseView[] {
  const pending = list.filter((e) => !e.done && !e.locked);
  const locked = list.filter((e) => !e.done && e.locked);
  const done = list.filter((e) => e.done);
  return [...pending, ...locked, ...done];
}

export function buildActive(detail: PlanDetail, marks: DoneMarks, today: string): Active | null {
  const days = flatten(detail, marks);
  const current = dayOf(days, today);
  if (!current) return null;
  const todayCounted = counted(current.exercises);
  const missed = days
    .filter((day) => day.week === current.week && day.date < today)
    .reverse()
    .flatMap((day) => day.exercises.filter((e) => !e.done && !e.locked));
  const tomorrow = current.planDay === 28 ? null : (days[current.planDay]?.exercises.filter((e) => !e.locked).length ?? 0);
  const ordered = displayOrder(current.exercises);
  return {
    state: 'active',
    date: today,
    susOffer: false,
    plan: { id: detail.id, status: 'active', startDate: detail.startDate, endDate: detail.endDate },
    week: current.week,
    day: current.planDay,
    isRestDay: current.exercises.length === 0,
    exercises: ordered,
    nextPlanExerciseId: ordered.find((e) => !e.done && !e.locked)?.id ?? null,
    doneCount: todayCounted.filter((e) => e.done).length,
    totalCount: todayCounted.length,
    missedThisWeek: missed,
    tomorrowExerciseCount: tomorrow,
    thisWeek: weekCard(days, current.week, today),
  };
}

/** The "Bu hafta" card of a suspended plan; null once today is after the plan's last day. */
export function buildSuspendedWeek(detail: PlanDetail, marks: DoneMarks, today: string): TodayWeekView | null {
  const days = flatten(detail, marks);
  const current = dayOf(days, today);
  if (!current) return null;
  return weekCard(days, current.week, today);
}

export function buildSummary(detail: PlanDetail, marks: DoneMarks): Completed['summary'] {
  const all = flatten(detail, marks).flatMap((day) => counted(day.exercises));
  const doneCount = all.filter((e) => e.done).length;
  return { doneCount, totalCount: all.length, percent: percentOf(doneCount, all.length) };
}
