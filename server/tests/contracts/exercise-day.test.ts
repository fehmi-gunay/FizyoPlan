import { describe, expect, it } from 'vitest';
import {
  completeExerciseBody,
  completeExerciseParams,
  completeExerciseResponse,
  examples,
  getExerciseDayResponse,
} from '../../src/exercise-day/contract.js';

// docs/api/exercise-day.md, KAPSAM § 6 and K-12: pain and difficulty 0-10 are required, the note has at most 500 characters.

describe('exercise-day contract', () => {
  it('parses every example with its response schema', () => {
    expect(getExerciseDayResponse.safeParse(examples.getExerciseDay).success).toBe(true);
    expect(getExerciseDayResponse.safeParse(examples.getExerciseDayDone).success).toBe(true);
    expect(getExerciseDayResponse.safeParse(examples.getExerciseDayLocked).success).toBe(true);
    expect(completeExerciseResponse.safeParse(examples.completeExercise).success).toBe(true);
    expect(completeExerciseResponse.safeParse(examples.completeExerciseSuspended).success).toBe(true);
  });

  it('accepts the limits of the feedback form', () => {
    expect(completeExerciseBody.safeParse({ pain: 0, difficulty: 10 }).success).toBe(true);
    expect(completeExerciseBody.safeParse({ pain: 3, difficulty: 4, note: 'x'.repeat(500) }).success).toBe(true);
  });

  it('rejects a missing, fractional or out-of-range pain or difficulty and a note over 500 characters', () => {
    expect(completeExerciseBody.safeParse({ difficulty: 4 }).success).toBe(false);
    expect(completeExerciseBody.safeParse({ pain: 3 }).success).toBe(false);
    expect(completeExerciseBody.safeParse({ pain: -1, difficulty: 4 }).success).toBe(false);
    expect(completeExerciseBody.safeParse({ pain: 3, difficulty: 11 }).success).toBe(false);
    expect(completeExerciseBody.safeParse({ pain: 2.5, difficulty: 4 }).success).toBe(false);
    expect(completeExerciseBody.safeParse({ pain: '3', difficulty: 4 }).success).toBe(false);
    expect(completeExerciseBody.safeParse({ pain: 3, difficulty: 4, note: 'x'.repeat(501) }).success).toBe(false);
  });

  it('drops keys the client must not set (K-2)', () => {
    const parsed = completeExerciseBody.parse({ pain: 3, difficulty: 4, userId: 9, done: true, planExerciseId: 5 });
    expect(parsed).toEqual({ pain: 3, difficulty: 4 });
  });

  it('rejects a bad path parameter', () => {
    expect(completeExerciseParams.safeParse({ planExerciseId: '12' }).success).toBe(true);
    expect(completeExerciseParams.safeParse({ planExerciseId: 'x' }).success).toBe(false);
  });

  it('shows a locked exercise without video and steps (K-17)', () => {
    const locked = getExerciseDayResponse.parse(examples.getExerciseDayLocked).planExercise;
    expect(locked.locked).toBe(true);
    expect(locked.canMark).toBe(false);
    expect(locked.exercise.videoUrl).toBeNull();
    expect(locked.exercise.steps).toBeNull();
  });

  it('never answers completed together with a suspension, nor suspended without one (K-13 before K-15)', () => {
    const both = { ...examples.completeExerciseSuspended, plan: { id: 7, status: 'completed' } };
    expect(completeExerciseResponse.safeParse(both).success).toBe(false);
    const missing = { ...examples.completeExerciseSuspended, suspension: null };
    expect(completeExerciseResponse.safeParse(missing).success).toBe(false);
  });
});
