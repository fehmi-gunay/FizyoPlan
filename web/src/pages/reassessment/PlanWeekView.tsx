import type { MyPlan, PlanDay, PlanExercise } from '../../api/reassessment.ts';
import { DayCard, DayCardList, type DayRow, type DayRowStatus } from '../../components/DayCard.tsx';
import { WeekSwitcher } from '../../components/WeekSwitcher.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { formatDay, formatRange, weekdayName, withPossessive } from './format.ts';

const t = tr.reassessment.myPlan;

// The state of one row (tasarim-dili.md § 7.25, K-12, K-17): done, "Yapılmadı" (not done on a day before today),
// "Bekliyor" (today), "Uzman incelemesinde" (locked); a future day's row has none. The server sends no per-row state
// (docs/api/reassessment.md).
function rowStatus(exercise: PlanExercise, date: string, today: string): DayRowStatus {
  if (exercise.locked) return 'locked';
  if (exercise.done) return 'done';
  if (date < today) return 'notDone';
  if (date === today) return 'waiting';
  return null;
}

function doseText(exercise: PlanExercise): string {
  return exercise.mode === 'timed'
    ? t.dose.timed(exercise.sets, exercise.durationSeconds ?? 0)
    : t.dose.reps(exercise.sets, exercise.reps ?? 0);
}

interface BuildRowOptions {
  today: string;
  // Rows of today and of past days are links only in an active plan (K-12; the contract)
  linksEnabled: boolean;
  week: number;
}

function buildRow(exercise: PlanExercise, date: string, { today, linksEnabled, week }: BuildRowOptions): DayRow {
  const status = rowStatus(exercise, date, today);
  const isLink = linksEnabled && date <= today;
  const word = status ? t.rowStatusWords[status] : '';
  return {
    id: String(exercise.id),
    name: exercise.name,
    region: tr.survey.steps.region.names[exercise.region],
    status,
    detail: exercise.feedback ? t.painDifficulty(exercise.feedback.pain, exercise.feedback.difficulty) : undefined,
    dose: doseText(exercise),
    // DECISION: how EX-1 learns it was opened from "Planım" (back link, same week) — chose the query
    // `?kaynak=plan&hafta=<n>` over router state because the address survives a reload and a shared link; the
    // design says only that the selected week stays in the address
    href: isLink ? `${paths.exercise}/${exercise.id}?kaynak=plan&hafta=${week}` : undefined,
    linkLabel: isLink ? t.rowLink(exercise.name, formatDay(date), word) : undefined,
  };
}

// Locked exercises are left out of the counters (K-17)
function counter(day: PlanDay, today: string, rows: readonly DayRow[]): string {
  const countable = day.exercises.filter((exercise) => !exercise.locked);
  if (day.date > today) return t.dayCounterPlanned(countable.length);
  const done = rows.filter((row) => row.status === 'done').length;
  return t.dayCounterDone(done, countable.length);
}

interface PlanWeekViewProps {
  plan: MyPlan;
  // Today of the API (Europe/Istanbul); a finished plan passes a date after its end so no day is "today"
  today: string;
  week: number;
  onWeekChange: (week: number) => void;
  linksEnabled: boolean;
}

// The week switcher with its summary line and the seven day cards of the chosen week (PL-5, ekranlar.md § 17.1)
export function PlanWeekView({ plan, today, week, onWeekChange, linksEnabled }: PlanWeekViewProps) {
  const summary = plan.weekSummaries.find((entry) => entry.week === week);
  const days = plan.weeks.find((entry) => entry.week === week)?.days ?? [];
  return (
    <>
      <WeekSwitcher
        value={week}
        onChange={onWeekChange}
        range={summary ? formatRange(summary.startDate, summary.endDate) : undefined}
        progress={summary ? t.weekProgress(summary.totalCount, withPossessive(summary.doneCount)) : undefined}
      />
      <DayCardList label={t.daysLabel(week)}>
        {days.map((day) => {
          const rows = day.exercises.map((exercise) => buildRow(exercise, day.date, { today, linksEnabled, week }));
          return (
            <DayCard
              key={day.date}
              title={t.dayTitle(weekdayName(day.date), formatDay(day.date))}
              counter={counter(day, today, rows)}
              rows={rows}
              isToday={day.date === today}
              isRest={day.exercises.length === 0}
            />
          );
        })}
      </DayCardList>
    </>
  );
}
