import { afterEach, describe, expect, it, vi } from 'vitest';
import { istanbulDate, istanbulDayStart, planDates } from '../../src/domain/clinical/k10-plan-dates.js';

describe('K-10 plan dates (Europe/Istanbul)', () => {
  it('K-10 day 1 is the approval date and the end date is day 28', () => {
    const dates = planDates(new Date('2027-03-10T09:00:00Z'));
    expect(dates.startDate).toBe('2027-03-10');
    expect(dates.endDate).toBe('2027-04-06'); // day 28 = start + 27 days
  });

  it('K-10 a plan is 28 days: the end date is exactly 27 days after the start date', () => {
    const dates = planDates(new Date('2027-05-01T09:00:00Z'));
    const days = (Date.parse(`${dates.endDate}T00:00:00Z`) - Date.parse(`${dates.startDate}T00:00:00Z`)) / 86_400_000;
    expect(days).toBe(27);
  });

  it('K-10 approval at 23:30 Istanbul time still belongs to that Istanbul day', () => {
    // 2027-03-10 23:30 in Istanbul (UTC+3) = 20:30 UTC
    expect(planDates(new Date('2027-03-10T20:30:00Z')).startDate).toBe('2027-03-10');
  });

  it('K-10 approval at 00:30 Istanbul time belongs to the new Istanbul day', () => {
    // 2027-03-11 00:30 in Istanbul = 21:30 UTC on March 10: the UTC date is one day earlier
    const dates = planDates(new Date('2027-03-10T21:30:00Z'));
    expect(dates.startDate).toBe('2027-03-11');
    expect(dates.endDate).toBe('2027-04-07');
  });

  it('K-10 the boundary is exactly Istanbul midnight (20:59:59.999 UTC vs 21:00:00 UTC)', () => {
    expect(istanbulDate(new Date('2027-03-10T20:59:59.999Z'))).toBe('2027-03-10');
    expect(istanbulDate(new Date('2027-03-10T21:00:00.000Z'))).toBe('2027-03-11');
  });

  it('K-10 stores UTC instants: the start is Istanbul midnight of day 1, the end is the start of day 29', () => {
    const dates = planDates(new Date('2027-03-10T09:00:00Z'));
    expect(dates.startsAt.toISOString()).toBe('2027-03-09T21:00:00.000Z');
    expect(dates.endsAt.toISOString()).toBe('2027-04-06T21:00:00.000Z');
  });

  it('K-10 counts correctly across a year end', () => {
    expect(planDates(new Date('2027-12-20T09:00:00Z')).endDate).toBe('2028-01-16');
  });

  it('K-10 counts correctly across a leap day', () => {
    expect(planDates(new Date('2028-02-10T09:00:00Z')).endDate).toBe('2028-03-08');
  });

  it('K-10 day 1 at 23:30 on the last day of a month moves the plan into the next month at 00:30', () => {
    expect(planDates(new Date('2027-01-31T20:30:00Z')).startDate).toBe('2027-01-31');
    expect(planDates(new Date('2027-01-31T21:30:00Z')).startDate).toBe('2027-02-01');
  });

  it('K-10 gives the UTC instant of the start of an Istanbul day', () => {
    expect(istanbulDayStart('2027-03-10').toISOString()).toBe('2027-03-09T21:00:00.000Z');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('K-10 does not read the clock: the dates are the same at two different system times', () => {
    const at = new Date('2027-03-10T09:00:00Z');
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2020-01-01T00:00:00Z'));
    const first = planDates(at);
    vi.setSystemTime(new Date('2035-12-31T23:59:59Z'));
    expect(planDates(at)).toEqual(first);
  });
});
