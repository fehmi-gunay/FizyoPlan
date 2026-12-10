import { tr } from '../../strings/tr.ts';

// Date and number formatting of PL-5 and PL-6. Dates arrive as `YYYY-MM-DD` (Europe/Istanbul, K-10) and are read
// as plain parts, never through a time zone; times arrive as ISO-8601 UTC and are shown in Europe/Istanbul.

const months = tr.form.months;
const t = tr.reassessment.dates;
const ISTANBUL = 'Europe/Istanbul';

interface DateParts {
  year: number;
  month: number; // 0-11
  day: number;
}

function parseDate(date: string): DateParts {
  const [year, month, day] = date.split('-').map(Number);
  return { year, month: month - 1, day };
}

// "7 Nisan"
export function formatDay(date: string): string {
  const { month, day } = parseDate(date);
  return `${day} ${months[month]}`;
}

// "Çarşamba"
export function weekdayName(date: string): string {
  const { year, month, day } = parseDate(date);
  const sundayFirst = new Date(Date.UTC(year, month, day)).getUTCDay();
  return t.weekdays[(sundayFirst + 6) % 7];
}

// "7 Nisan'da"
export function formatDayAt(date: string): string {
  const { month, day } = parseDate(date);
  return `${day} ${t.monthsAt[month]}`;
}

// "22 Mart – 18 Nisan", "29 Mart – 4 Nisan"; `withYear` adds the year(s): "22 Mart – 18 Nisan 2027"
export function formatRange(start: string, end: string, withYear = false): string {
  const a = parseDate(start);
  const b = parseDate(end);
  const sameMonth = a.year === b.year && a.month === b.month;
  const startText = sameMonth ? `${a.day}` : `${a.day} ${months[a.month]}${withYear && a.year !== b.year ? ` ${a.year}` : ''}`;
  return `${startText} – ${b.day} ${months[b.month]}${withYear ? ` ${b.year}` : ''}`;
}

export function yearOf(date: string): number {
  return parseDate(date).year;
}

// "Bugün" date in Istanbul for a moment (the page's own clock; only used where the API sends no date)
export function istanbulDate(moment: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ISTANBUL,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(moment);
  return parts;
}

interface ClockParts {
  date: string;
  hour: number;
  minute: number;
}

function istanbulClock(iso: string): ClockParts {
  const moment = new Date(iso);
  const hm = new Intl.DateTimeFormat('en-GB', {
    timeZone: ISTANBUL,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(moment);
  const [hour, minute] = hm.split(':').map(Number);
  return { date: istanbulDate(moment), hour, minute };
}

// The "-de/-da/-te/-ta" suffix of a spoken number below 60 (by how the last word is pronounced)
const UNIT_AT = ['da', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da']; // sıfır bir iki üç dört beş altı yedi sekiz dokuz
const TENS_AT: Record<number, string> = { 1: 'da', 2: 'de', 3: 'da', 4: 'ta', 5: 'de' }; // on yirmi otuz kırk elli

function atSuffix(n: number): string {
  const unit = n % 10;
  if (unit !== 0 || n === 0) return UNIT_AT[unit];
  return TENS_AT[n / 10];
}

// "10:12'de": the suffix follows the minutes, or the hour when the minutes are 00
export function formatClockAt(hour: number, minute: number): string {
  const text = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return `${text}'${atSuffix(minute === 0 ? hour : minute)}`;
}

// "Bugün 10:12'de" for today, "6 Nisan 10:12'de" for an earlier day
export function formatMomentAt(iso: string, today: Date = new Date()): string {
  const { date, hour, minute } = istanbulClock(iso);
  const clock = formatClockAt(hour, minute);
  return date === istanbulDate(today) ? `${t.today} ${clock}` : `${formatDay(date)} ${clock}`;
}

// The day an ISO moment falls on in Istanbul
export function istanbulDayOf(iso: string): string {
  return istanbulDate(new Date(iso));
}

// Third-person possessive of a number, as in "20 egzersizden 8'i", "9'u", "72'si" (follows how the number is read)
const UNIT_POSSESSIVE = ['ı', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u']; // sıfır bir iki üç dört beş altı yedi sekiz dokuz
const TENS_POSSESSIVE: Record<number, string> = { 1: 'u', 2: 'si', 3: 'u', 4: 'ı', 5: 'si', 6: 'ı', 7: 'i', 8: 'i', 9: 'ı' };

function possessiveSuffix(n: number): string {
  if (n >= 100 && n % 100 === 0) return n % 1000 === 0 ? 'i' : 'ü'; // yüz, bin
  const rest = n % 100;
  if (rest === 0) return UNIT_POSSESSIVE[0];
  const unit = rest % 10;
  if (unit !== 0) return UNIT_POSSESSIVE[unit];
  return TENS_POSSESSIVE[rest / 10];
}

// "8'i", "9'u", "20'si", "72'si"
export function withPossessive(n: number): string {
  return `${n}'${possessiveSuffix(n)}`;
}
