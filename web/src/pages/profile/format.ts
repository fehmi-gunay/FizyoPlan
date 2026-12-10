// Date and number text of the profile pages. Intl does the Turkish month and day names; the API's calendar dates
// ("YYYY-MM-DD") are read as UTC dates so the user's time zone cannot move them, and API times (ISO UTC) are shown in
// Europe/Istanbul (KAPSAM § 4.4 K-10).
const LOCALE = 'tr-TR';
const ZONE = 'Europe/Istanbul';

function calendarDate(value: string): Date {
  const [year = 1970, month = 1, day = 1] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function calendarFormat(options: Intl.DateTimeFormatOptions, value: string): string {
  return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: 'UTC' }).format(calendarDate(value));
}

// "14 Mayıs 1974" from "1974-05-14"
export function formatDate(value: string): string {
  return calendarFormat({ day: 'numeric', month: 'long', year: 'numeric' }, value);
}

// "Çarşamba · 7 Nisan" from "2027-04-07"
export function formatDayTitle(value: string): string {
  const weekday = calendarFormat({ weekday: 'long' }, value);
  return `${weekday} · ${calendarFormat({ day: 'numeric', month: 'long' }, value)}`;
}

// "22 Mart – 18 Nisan 2027" (the year once when both are in the same year)
export function formatDateRange(start: string, end: string): string {
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const from = sameYear ? calendarFormat({ day: 'numeric', month: 'long' }, start) : formatDate(start);
  return `${from} – ${formatDate(end)}`;
}

// "22 Mart 2027" from an ISO time
export function formatInstantDate(value: string): string {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONE }).format(new Date(value));
}

// "22 Mart 2027, 10:02" from an ISO time
export function formatInstant(value: string): string {
  const time = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: ZONE }).format(
    new Date(value),
  );
  return `${formatInstantDate(value)}, ${time}`;
}

// 72 -> "72", 74.5 -> "74,5"
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(value);
}
