import type { PlanRegion } from '../../api/panel-review.ts';
import { commonStrings } from '../../strings/common.ts';
import { panelReviewStrings, weekdayNames } from '../../strings/panel-review.ts';

const months = commonStrings.form.months;
const t = panelReviewStrings.panelReview;

// Calendar days travel as "YYYY-MM-DD" (Europe/Istanbul, K-10): read the parts, never a timezone-shifted Date
export function parseDay(day: string): { year: number; month: number; date: number } {
  const [year, month, date] = day.split('-').map(Number);
  return { year: year ?? 0, month: (month ?? 1) - 1, date: date ?? 1 };
}

export function todayIstanbul(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
}

export function addDays(day: string, count: number): string {
  const { year, month, date } = parseDay(day);
  return new Date(Date.UTC(year, month, date + count)).toISOString().slice(0, 10);
}

// "22 Mart 2027"
export function formatDay(day: string): string {
  const { year, month, date } = parseDay(day);
  return `${date} ${months[month]} ${year}`;
}

// "22 Mart" (no year)
export function formatDayShort(day: string): string {
  const { month, date } = parseDay(day);
  return `${date} ${months[month]}`;
}

// "Pazartesi · 22 Mart"
export function formatDayTitle(day: string): string {
  const { year, month, date } = parseDay(day);
  const weekday = new Date(Date.UTC(year, month, date)).getUTCDay();
  return `${weekdayNames[weekday] ?? ''} · ${date} ${months[month]}`;
}

// A date and time from an ISO instant, in Europe/Istanbul: "7 Nisan 2027, 09:40"
export function formatDateTime(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const day = `${get('year')}-${get('month')}-${get('day')}`;
  return `${formatDay(day)}, ${get('hour')}:${get('minute')}`;
}

// The calendar day (Europe/Istanbul) of an ISO instant
export function dayOfInstant(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date(iso));
}

// "22 Mart – 18 Nisan 2027"; the month is written once when both days share it ("1 – 28 Nisan 2027")
export function formatRange(from: string, to: string): string {
  const a = parseDay(from);
  const b = parseDay(to);
  if (a.year === b.year && a.month === b.month) return `${a.date} – ${b.date} ${months[b.month]} ${b.year}`;
  if (a.year === b.year) return `${a.date} ${months[a.month]} – ${b.date} ${months[b.month]} ${b.year}`;
  return `${formatDay(from)} – ${formatDay(to)}`;
}

// "5 – 11 Nisan" or "29 Mart – 4 Nisan" (a week, no year)
export function formatWeekRange(from: string, to: string): string {
  const a = parseDay(from);
  const b = parseDay(to);
  if (a.month === b.month) return `${a.date} – ${b.date} ${months[b.month]}`;
  return t.review.weekRange(formatDayShort(from), formatDayShort(to));
}

// "Bel, Boyun"
export function formatRegions(regions: readonly PlanRegion[]): string {
  return regions.map((region) => t.regions[region]).join(', ');
}
