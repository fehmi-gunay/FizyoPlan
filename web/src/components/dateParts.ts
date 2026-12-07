import type { DateParts } from './DateField.tsx';

export const EMPTY_DATE_PARTS: DateParts = { day: '', month: '', year: '' };

// Years of the birth date list, newest first: 18 years back from this year to 100 years back (KAPSAM § 6, age 18–100)
export function birthYears(thisYear: number): number[] {
  const years: number[] = [];
  for (let year = thisYear - 18; year >= thisYear - 100; year -= 1) years.push(year);
  return years;
}

// "2009-12-30" from the three lists; null while one is empty or the day does not exist in that month (31 February)
export function toIsoDate(parts: DateParts): string | null {
  const day = Number(parts.day);
  const month = Number(parts.month);
  const year = Number(parts.year);
  if (!parts.day || !parts.month || !parts.year) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
