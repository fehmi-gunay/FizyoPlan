import { paths } from '../../routes.ts';

// Dates and times of the admin pages: shown in Europe/Istanbul (KAPSAM § 4.3 K-10), Turkish month names from `Intl`.
const ZONE = 'Europe/Istanbul';
const LOCALE = 'tr-TR';

const dateFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONE, day: 'numeric', month: 'long', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hour12: false });
const dayKeyFormat = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
const longDayFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  weekday: 'long',
});
const plainDayFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });

// "7 Nisan 2027"
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

// "09:52"
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

// "7 Nisan 2027, 09:52"
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

function dayToUtc(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

// A calendar day "YYYY-MM-DD" as "7 Nisan 2027"
export function formatDay(day: string): string {
  return plainDayFormat.format(dayToUtc(day));
}

// "7 Nisan 2027 Çarşamba"
export function formatLongDay(day: string): string {
  return longDayFormat.format(dayToUtc(day));
}

// Today's calendar day in Istanbul, "YYYY-MM-DD"
export function todayInIstanbul(now: Date = new Date()): string {
  return dayKeyFormat.format(now);
}

export function addDays(day: string, days: number): string {
  const date = dayToUtc(day);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// The same day one year earlier (29 February goes to 28 February)
export function oneYearBefore(day: string): string {
  const [year, month, dayOfMonth] = day.split('-').map(Number);
  const date = new Date(Date.UTC((year ?? 1970) - 1, (month ?? 1) - 1, dayOfMonth ?? 1, 12));
  // Feb 29 minus a year overflows into March 1: step back to the last day of February
  if (date.getUTCMonth() !== (month ?? 1) - 1) date.setUTCDate(0);
  return date.toISOString().slice(0, 10);
}

export function isDayKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = dayToUtc(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function expertPath(id: number): string {
  return paths.panel.expertDetail.replace(':expertId', String(id));
}

// Title, first name and last name joined with spaces ("Fzt. Deniz Uçar"); an account without a title has none
export function displayName(account: { title: string | null; firstName: string; lastName: string }): string {
  return [account.title, account.firstName, account.lastName].filter((part) => part && part.trim() !== '').join(' ');
}
