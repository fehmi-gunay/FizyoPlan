import { describe, expect, it } from 'vitest';
import { checkCompletion } from '../../src/domain/clinical/k15-completion.js';
import type { PlanExercise, PlanStatus } from '../../src/domain/clinical/types.js';
import { makePlanExercise } from './fixtures.js';

const endDate = '2027-04-06'; // day 28 of a plan that started on 2027-03-10
const midPlan = new Date('2027-03-20T09:00:00Z');

function check(planExercises: PlanExercise[], now = midPlan, status: PlanStatus = 'active') {
  return checkCompletion({ status, planExercises, endDate, now });
}

describe('K-15 completion check', () => {
  it('K-15 completes when every plan exercise is done', () => {
    const done = [makePlanExercise({ id: 1, done: true }), makePlanExercise({ id: 2, done: true })];
    expect(check(done)).toEqual({ kind: 'completed', reason: 'all_done' });
  });

  it('K-15 does not complete while one plan exercise is not done', () => {
    const items = [makePlanExercise({ id: 1, done: true }), makePlanExercise({ id: 2, done: false })];
    expect(check(items)).toEqual({ kind: 'not_completed' });
  });

  it('K-15 ignores locked exercises (K-17): the plan completes when all unlocked ones are done', () => {
    const items = [
      makePlanExercise({ id: 1, done: true }),
      makePlanExercise({ id: 2, done: false, locked: true }),
    ];
    expect(check(items)).toEqual({ kind: 'completed', reason: 'all_done' });
  });

  it('K-15 does not complete when an unlocked exercise is open, even if the locked ones are done', () => {
    const items = [
      makePlanExercise({ id: 1, done: false }),
      makePlanExercise({ id: 2, done: true, locked: true }),
    ];
    expect(check(items)).toEqual({ kind: 'not_completed' });
  });

  it('K-15 does not complete by "all done" when every exercise is locked or there are none (before the end date)', () => {
    // DECISION: "every unlocked plan exercise is done" is true for an empty set; completing then would end a plan
    // whose exercises are only under review. The end date still completes it.
    expect(check([makePlanExercise({ locked: true })])).toEqual({ kind: 'not_completed' });
    expect(check([])).toEqual({ kind: 'not_completed' });
  });

  it('K-15 completes when the end date has passed, missed items stay not done', () => {
    // 2027-04-07 00:30 Istanbul = 2027-04-06 21:30 UTC
    const items = [makePlanExercise({ id: 1, done: false })];
    expect(check(items, new Date('2027-04-06T21:30:00Z'))).toEqual({ kind: 'completed', reason: 'end_date_passed' });
  });

  it('K-15 does not complete on the end date itself (23:30 Istanbul time on day 28)', () => {
    // 2027-04-06 23:30 Istanbul = 20:30 UTC
    const items = [makePlanExercise({ id: 1, done: false })];
    expect(check(items, new Date('2027-04-06T20:30:00Z'))).toEqual({ kind: 'not_completed' });
  });

  it('K-15 the end date check also completes a plan with only locked exercises', () => {
    const items = [makePlanExercise({ locked: true })];
    expect(check(items, new Date('2027-04-06T21:30:00Z'))).toEqual({ kind: 'completed', reason: 'end_date_passed' });
  });

  it('K-15 reports "all done" when everything is done after the end date too', () => {
    const items = [makePlanExercise({ done: true })];
    expect(check(items, new Date('2027-05-01T09:00:00Z'))).toEqual({ kind: 'completed', reason: 'all_done' });
  });

  it('K-15 only an active plan can complete: any other state is ERR_INVALID_STATE', () => {
    const others: PlanStatus[] = ['pending_approval', 'suspended', 'under_review', 'completed', 'terminated'];
    for (const status of others) {
      expect(check([makePlanExercise({ done: true })], midPlan, status)).toEqual({
        kind: 'invalid_state',
        code: 'ERR_INVALID_STATE',
      });
    }
  });

  // Fehmi, 2026-12-07 (c): an invalid end date or time never completes a plan.
  it.each([
    ['empty string', ''],
    ['free text', 'tomorrow'],
    ['wrong format', '06-04-2027'],
    ['no leading zeros', '2027-4-6'],
    ['not a calendar day', '2027-02-30'],
    ['month 13', '2027-13-01'],
    ['with a time part', '2027-04-06T00:00:00Z'],
  ])('K-15 rejects an invalid end date with ERR_INVALID_INPUT (%s)', (_name, bad) => {
    const result = checkCompletion({
      status: 'active',
      planExercises: [makePlanExercise({ done: false })],
      endDate: bad,
      now: new Date('2030-01-01T00:00:00Z'),
    });
    expect(result).toEqual({ kind: 'invalid_input', code: 'ERR_INVALID_INPUT' });
  });

  it('K-15 rejects an invalid "now" with ERR_INVALID_INPUT', () => {
    const result = checkCompletion({
      status: 'active',
      planExercises: [makePlanExercise({ done: false })],
      endDate,
      now: new Date(Number.NaN),
    });
    expect(result).toEqual({ kind: 'invalid_input', code: 'ERR_INVALID_INPUT' });
  });

  it('K-15 accepts a real leap day as the end date', () => {
    const result = checkCompletion({
      status: 'active',
      planExercises: [makePlanExercise({ done: false })],
      endDate: '2028-02-29',
      now: new Date('2028-02-28T09:00:00Z'),
    });
    expect(result).toEqual({ kind: 'not_completed' });
  });
});
