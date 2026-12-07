// KAPSAM § 4.4 K-10: a plan is 4 weeks. On approval, day 1 = the approval date and the end date = day 28. Dates are in
// Turkey time (Europe/Istanbul); the instants are stored as UTC. No date library: Intl only. "Now" is always a
// parameter, never read from the clock here.
const TIME_ZONE = 'Europe/Istanbul';
export const PLAN_LENGTH_DAYS = 28;

const dateParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function istanbulParts(instant: Date): Record<string, number> {
  const parts: Record<string, number> = {};
  for (const part of dateParts.formatToParts(instant)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return parts;
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

/** The calendar date in Istanbul of an instant, as `YYYY-MM-DD`. */
export function istanbulDate(instant: Date): string {
  const p = istanbulParts(instant);
  return `${pad(p['year'] ?? 0, 4)}-${pad(p['month'] ?? 0)}-${pad(p['day'] ?? 0)}`;
}

/** Istanbul wall-clock time of an instant minus the instant itself, in milliseconds (+3 hours today). */
function offsetMs(instant: Date): number {
  const p = istanbulParts(instant);
  const asUtc = Date.UTC(p['year'] ?? 0, (p['month'] ?? 1) - 1, p['day'] ?? 1, p['hour'] ?? 0, p['minute'] ?? 0, p['second'] ?? 0);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** True for a real calendar date written exactly as `YYYY-MM-DD`. */
export function isValidDate(date: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const moved = new Date(Date.UTC(year, month - 1, day));
  return moved.getUTCFullYear() === year && moved.getUTCMonth() === month - 1 && moved.getUTCDate() === day;
}

function parseDate(date: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new RangeError(`Not a YYYY-MM-DD date: ${date}`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** The UTC instant at which the given Istanbul calendar day (`YYYY-MM-DD`) starts. */
export function istanbulDayStart(date: string): Date {
  const { year, month, day } = parseDate(date);
  const wall = Date.UTC(year, month - 1, day);
  const first = wall - offsetMs(new Date(wall));
  return new Date(wall - offsetMs(new Date(first)));
}

/** `date` plus `days` calendar days, as `YYYY-MM-DD` (pure calendar arithmetic, no time zone involved). */
export function addDays(date: string, days: number): string {
  const { year, month, day } = parseDate(date);
  const moved = new Date(Date.UTC(year, month - 1, day + days));
  return `${pad(moved.getUTCFullYear(), 4)}-${pad(moved.getUTCMonth() + 1)}-${pad(moved.getUTCDate())}`;
}

export interface PlanDates {
  /** Day 1: the Istanbul date of the approval. */
  startDate: string;
  /** Day 28, the last day of the plan. */
  endDate: string;
  /** UTC instant at which day 1 starts (Istanbul midnight). */
  startsAt: Date;
  /** UTC instant at which day 29 starts: the plan is over from this instant (exclusive end). */
  endsAt: Date;
}

export function planDates(approvedAt: Date): PlanDates {
  const startDate = istanbulDate(approvedAt);
  const endDate = addDays(startDate, PLAN_LENGTH_DAYS - 1);
  return {
    startDate,
    endDate,
    startsAt: istanbulDayStart(startDate),
    endsAt: istanbulDayStart(addDays(startDate, PLAN_LENGTH_DAYS)),
  };
}
