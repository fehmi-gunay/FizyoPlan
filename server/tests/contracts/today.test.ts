import { describe, expect, it } from 'vitest';
import { examples, getTodayResponse } from '../../src/today/contract.js';

// docs/api/today.md: every state example parses; the state decides the fields.

describe('today contract', () => {
  it.each(Object.entries(examples))('parses the %s example', (_name, example) => {
    expect(getTodayResponse.safeParse(example).success).toBe(true);
  });

  it('covers every state', () => {
    const states = Object.values(examples).map((example) => example.state);
    expect(new Set(states)).toEqual(
      new Set(['no_survey', 'no_plan', 'pending_approval', 'active', 'suspended', 'under_review', 'completed']),
    );
  });

  it('rejects an active state without its exercises, an unknown state and a bad date', () => {
    const withoutExercises: Record<string, unknown> = { ...examples.active };
    delete withoutExercises.exercises;
    expect(getTodayResponse.safeParse(withoutExercises).success).toBe(false);
    expect(getTodayResponse.safeParse({ ...examples.noPlan, state: 'paused' }).success).toBe(false);
    expect(getTodayResponse.safeParse({ ...examples.noPlan, date: '07.04.2027' }).success).toBe(false);
  });

  it('needs a week strip of seven days', () => {
    const short = { ...examples.active, thisWeek: { ...examples.active.thisWeek, days: examples.active.thisWeek.days.slice(0, 6) } };
    expect(getTodayResponse.safeParse(short).success).toBe(false);
  });
});
