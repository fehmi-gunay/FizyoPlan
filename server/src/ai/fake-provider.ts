import type { AiPlanRequest, AiProvider } from './types.js';

/** Days of a week that get exercises: Monday to Thursday and Saturday (Friday and Sunday are rest days, K-10). */
const EXERCISE_DAYS = [1, 2, 3, 4, 6] as const;
const PER_DAY = 3;

/**
 * Prototype 1 provider (until İP-28): picks deterministically from the candidate list, no network, no randomness.
 * For each of the 4 weeks and each exercise day it takes the next candidates in turn, at the lowest dose the
 * candidate allows. The same request always gives the same answer.
 */
export function createFakeAiProvider(): AiProvider {
  return {
    suggest(_prompt, request: AiPlanRequest) {
      const answer: unknown[] = [];
      const candidates = request.candidates;
      if (candidates.length === 0) return Promise.resolve(answer);
      let next = 0;
      for (let week = 1; week <= 4; week += 1) {
        for (const day of EXERCISE_DAYS) {
          const count = Math.min(PER_DAY, candidates.length);
          for (let i = 0; i < count; i += 1) {
            const candidate = candidates[(next + i) % candidates.length]!;
            answer.push({
              exerciseId: candidate.exerciseId,
              week,
              day,
              sets: candidate.setsMin,
              reps: candidate.measure === 'reps' ? candidate.repsMin : null,
              durationSeconds: candidate.measure === 'duration' ? candidate.durationMin : null,
            });
          }
          next += count;
        }
      }
      return Promise.resolve(answer);
    },
  };
}
