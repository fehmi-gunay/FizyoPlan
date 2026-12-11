import type { PlanDay, PlanDayExercise, PlanDetail, PlanRegion, RiskReason } from '../../api/plan.ts';
import { tr } from '../../strings/tr.ts';

const t = tr.newPlan;
const regionNames: Record<PlanRegion, string> = tr.survey.steps.region.names;
// Order of the API contract, as in the survey summary
const REGION_ORDER: readonly PlanRegion[] = ['lower_back', 'neck', 'shoulder', 'knee'];

// A calendar day `YYYY-MM-DD` (Europe/Istanbul already, K-10) is formatted as a pure date: UTC, no zone shift.
function calendarDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

// "22 Mart Pazartesi"
export function formatLongDate(day: string): string {
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' }).format(
    calendarDate(day),
  );
}

// "Pazartesi · 22 Mart"
export function formatDayTitle(day: string): string {
  const date = calendarDate(day);
  const weekday = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', timeZone: 'UTC' }).format(date);
  const rest = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(date);
  return t.preview.dayTitle(weekday, rest);
}

// "2 × 8 tekrar" or "2 × 20 sn" (the server says which one, `mode`)
export function formatDose(exercise: PlanDayExercise): string {
  return exercise.mode === 'timed'
    ? t.preview.doseTimed(exercise.sets, exercise.durationSeconds ?? 0)
    : t.preview.doseReps(exercise.sets, exercise.reps ?? 0);
}

export function regionName(region: PlanRegion): string {
  return regionNames[region];
}

// "Bel, boyun": pain regions of the plan in contract order, the first capitalised
export function formatRegions(plan: PlanDetail): string {
  const used = new Set<PlanRegion>();
  for (const week of plan.weeks) for (const day of week.days) for (const ex of day.exercises) used.add(ex.region);
  return REGION_ORDER.filter((region) => used.has(region))
    .map((region, index) => (index === 0 ? regionNames[region] : regionNames[region].toLocaleLowerCase('tr')))
    .join(', ');
}

// "5" when every week is the same, "4-5" when they differ
function range(values: number[]): string {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return min === max ? String(max) : `${min}-${max}`;
}

function trainingDays(days: readonly PlanDay[]): PlanDay[] {
  return days.filter((day) => day.exercises.length > 0);
}

export function trainingDaysPerWeek(plan: PlanDetail): string {
  return range(plan.weeks.map((week) => trainingDays(week.days).length));
}

export function exercisesPerDay(plan: PlanDetail): string {
  const counts = plan.weeks.flatMap((week) => trainingDays(week.days).map((day) => day.exercises.length));
  return range(counts.length > 0 ? counts : [0]);
}

// First and last calendar day of the plan: before approval these are the dates "if approved today" (K-10)
export function planSpan(plan: PlanDetail): { first: string; last: string } {
  const first = plan.weeks[0]?.days[0]?.date ?? '';
  const lastWeek = plan.weeks[plan.weeks.length - 1];
  const last = lastWeek?.days[lastWeek.days.length - 1]?.date ?? '';
  return { first, last };
}

// The line of a risk reason (PL-2): a red-flag label is the specialist's text as stored, the others are built here.
// Never a rule name, threshold or code (ekranlar.md § 7.1).
export function riskReasonText(reason: RiskReason): string {
  const summary = tr.survey.steps.summary;
  switch (reason.kind) {
    case 'red_flag':
      return reason.label;
    case 'recent_surgery':
      return t.risk.answerYes(summary.surgeryQuestion);
    case 'trauma_history':
      return t.risk.answerYes(summary.traumaQuestion);
  }
}
