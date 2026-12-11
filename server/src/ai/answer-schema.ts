import { z } from 'zod';
import { AiError } from './types.js';

/** Upper bound on the answer size: 4 weeks x 7 days x a few exercises; a longer list is not a plan answer. */
export const MAX_SUGGESTIONS = 500;

/** The JSON schema of the answer (K-6): a list of {exerciseId, week 1-4, day 1-7, sets, reps, durationSeconds}. */
export const aiAnswerSchema = z
  .array(
    z.strictObject({
      exerciseId: z.number().int().positive(),
      week: z.number().int().min(1).max(4),
      day: z.number().int().min(1).max(7),
      sets: z.number().int().positive(),
      // The value of the candidate's own measure is a positive whole number, the other one is null (the clinical
      // filter ignores a value of the unused measure, K-8)
      reps: z.number().int().positive().nullable(),
      durationSeconds: z.number().int().positive().nullable(),
    }),
  )
  .max(MAX_SUGGESTIONS);

export type AiAnswer = z.infer<typeof aiAnswerSchema>;

/** Checks the raw answer; anything that does not match is rejected as ERR_AI_INVALID_RESPONSE (K-6). */
export function parseAiAnswer(raw: unknown): AiAnswer {
  const result = aiAnswerSchema.safeParse(raw);
  if (!result.success) throw new AiError('ERR_AI_INVALID_RESPONSE');
  return result.data;
}
