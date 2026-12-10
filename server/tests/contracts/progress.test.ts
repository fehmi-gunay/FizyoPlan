import { describe, expect, it } from 'vitest';
import { examples, getProgressResponse } from '../../src/progress/contract.js';

// docs/api/progress.md (PR-1): every state example parses.

describe('progress contract', () => {
  it.each(Object.entries(examples))('parses the %s example', (_name, example) => {
    expect(getProgressResponse.safeParse(example).success).toBe(true);
  });

  it('needs the four weeks of a plan', () => {
    const short = { ...examples.getProgress, weeks: examples.getProgress.weeks.slice(0, 3) };
    expect(getProgressResponse.safeParse(short).success).toBe(false);
  });

  it('rejects a percentage over 100, a daily average over 10 and an unknown state', () => {
    const over = { ...examples.getProgress, summary: { ...examples.getProgress.summary, percent: 101 } };
    expect(getProgressResponse.safeParse(over).success).toBe(false);
    const high = { ...examples.getProgress, series: [{ date: '2027-04-07', pain: 10.5, difficulty: 3 }] };
    expect(getProgressResponse.safeParse(high).success).toBe(false);
    expect(getProgressResponse.safeParse({ state: 'later' }).success).toBe(false);
  });

  it('rejects a daily average with two decimals and a plan state that waits for approval', () => {
    const fine = { ...examples.getProgress, series: [{ date: '2027-04-07', pain: 3.8, difficulty: 5 }] };
    expect(getProgressResponse.safeParse(fine).success).toBe(true);
    const long = { ...examples.getProgress, series: [{ date: '2027-04-07', pain: 3.84, difficulty: 5 }] };
    expect(getProgressResponse.safeParse(long).success).toBe(false);
    const pending = { ...examples.getProgress, plan: { ...examples.getProgress.plan, status: 'pending_approval' } };
    expect(getProgressResponse.safeParse(pending).success).toBe(false);
  });
});
