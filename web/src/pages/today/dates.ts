import { commonStrings } from '../../strings/common.ts';
import { tr } from '../../strings/tr.ts';

// A plan day is a calendar day in Europe/Istanbul (K-10): the API sends "YYYY-MM-DD" and the page never turns it
// into a local time, so it cannot move to another day.
function parts(date: string): { year: number; month: number; day: number; weekday: number } {
  const [year = 1970, month = 1, day = 1] = date.split('-').map(Number);
  return { year, month, day, weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay() };
}

// "7 Nisan"
export function dayMonth(date: string): string {
  const { month, day } = parts(date);
  return `${day} ${commonStrings.form.months[month - 1] ?? ''}`;
}

// "7 Nisan Çarşamba"
export function dayMonthWeekday(date: string): string {
  return `${dayMonth(date)} ${tr.today.weekdays[parts(date).weekday] ?? ''}`;
}

// "Çar"
export function weekdayShort(date: string): string {
  return tr.today.weekdaysShort[parts(date).weekday] ?? '';
}

export function dayOfMonth(date: string): number {
  return parts(date).day;
}

// Today's date in Europe/Istanbul from the browser clock: only for the header while the answer has not come (TD-1k/l)
export function istanbulToday(): string {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return formatted;
}

// Day of the week (1-7) of a plan day 1-28
export function dayInWeek(planDay: number): number {
  return ((planDay - 1) % 7) + 1;
}
