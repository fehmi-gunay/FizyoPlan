// Date and number text of the profile pages. Intl does the Turkish month and day names; the API's calendar dates
// ("YYYY-MM-DD") are read as UTC dates so the user's time zone cannot move them, and API times (ISO UTC) are shown in
// Europe/Istanbul (KAPSAM § 4.4 K-10).
import { tr } from '../../strings/tr.ts';

const LOCALE = 'tr-TR';
const sep = tr.profile.separators;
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
  return `${weekday}${sep.dot}${calendarFormat({ day: 'numeric', month: 'long' }, value)}`;
}

// "22 Mart – 18 Nisan 2027" (the year once when both are in the same year)
export function formatDateRange(start: string, end: string): string {
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const from = sameYear ? calendarFormat({ day: 'numeric', month: 'long' }, start) : formatDate(start);
  return `${from}${sep.range}${formatDate(end)}`;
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
  return `${formatInstantDate(value)}${sep.list}${time}`;
}

// 72 -> "72", 74.5 -> "74,5"
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(value);
}

// Locative suffix after a number: by how the last number word of the year is said ("iki bin yirmi yedi" -> "de").
// Digit words: 1 bir, 2 iki, 7 yedi, 8 sekiz take "de"; 3 üç, 4 dört, 5 beş "te"; 0, 6 altı, 9 dokuz "da".
const AFTER_DIGIT: Record<string, string> = { '1': 'de', '2': 'de', '3': 'te', '4': 'te', '5': 'te', '6': 'da', '7': 'de', '8': 'de', '9': 'da' };
// Tens when the last digit is 0 (10 on, 20 yirmi, 30 otuz, 40 kırk, ...); 00 ends in "yüz" / "bin": "de"
const AFTER_TENS: Record<string, string> = { '0': 'de', '1': 'da', '2': 'de', '3': 'da', '4': 'ta', '5': 'de', '6': 'ta', '7': 'te', '8': 'de', '9': 'da' };

// "7 Nisan 2027" -> "7 Nisan 2027'de" (the text always ends in the year)
export function withLocative(text: string): string {
  const digits = text.replace(/\D/g, '');
  const last = digits.slice(-1);
  const suffix = last === '0' ? (AFTER_TENS[digits.slice(-2, -1)] ?? 'de') : (AFTER_DIGIT[last] ?? 'de');
  return `${text}'${suffix}`;
}

// "7 Nisan 2027'de" from an ISO time
export function formatInstantDateAt(value: string): string {
  return withLocative(formatInstantDate(value));
}
