import type { AiPlanRequest, AiPrompt } from './types.js';

/**
 * The version of the prompt template; the plan stores it (K-8). Change the text below only together with a new
 * version string, so a stored plan says which wording produced it.
 */
export const PROMPT_VERSION = 'plan-v1';

const SYSTEM = [
  'You build a 4-week home exercise plan for an adult with musculoskeletal pain.',
  'Choose ONLY from the candidate exercises given in the request; never invent an exercise id.',
  'Answer with a JSON array only. Each item: {"exerciseId", "week" (1-4), "day" (1-7), "sets", "reps", "durationSeconds"}.',
  'Stay inside each candidate\'s sets, reps and duration limits.',
  'You do not diagnose. No text outside the JSON array.',
].join('\n');

/** Fills the versioned template with the request (only the K-6 fields exist on it). */
export function renderPrompt(request: AiPlanRequest): AiPrompt {
  return {
    version: PROMPT_VERSION,
    system: SYSTEM,
    user: JSON.stringify(request),
  };
}
