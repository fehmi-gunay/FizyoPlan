// KAPSAM § 4.3 K-1 and § 6: the age comes from the birth date. Day boundaries are Europe/Istanbul days (K-10);
// "now" is always a parameter so the 18th-birthday boundary can be tested.

const istanbulDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The calendar day of `now` in Istanbul as `YYYY-MM-DD`. */
export function istanbulToday(now: Date): string {
  return istanbulDay.format(now);
}

/** Whole years between two `YYYY-MM-DD` days (the birthday counts on its own day). */
export function ageOn(birthDate: string, today: string): number {
  const [by, bm, bd] = birthDate.split('-').map(Number) as [number, number, number];
  const [ty, tm, td] = today.split('-').map(Number) as [number, number, number];
  const hadBirthday = tm > bm || (tm === bm && td >= bd);
  return ty - by - (hadBirthday ? 0 : 1);
}

/** True when `value` is a real calendar day written as `YYYY-MM-DD` (not 2024-02-30). */
export function isCalendarDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
