import { z } from 'zod';
import { ACTIVITY_LEVELS, PAIN_REGIONS } from '../db/schema/survey.js';

// KAPSAM § 6 and § 4.4 K-3. Only the listed fields are read: any other field (userId, age, role, …) is dropped by
// zod, so it can never reach the database (K-2; the age comes from the birth date, never from the body).

const heightCm = z.number().int().min(100).max(250);

// At most one decimal place; compared with a small tolerance because 1.1 * 10 is not exactly 11 in floating point
const weightKg = z
  .number()
  .min(30)
  .max(300)
  .refine((value) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-6);

// "Hiçbiri" is an empty array. A repeated item is rejected: the list is a set.
const itemList = z
  .array(z.string().min(1).max(60))
  .max(200)
  .refine((items) => new Set(items).size === items.length);

export const surveyBody = z.object({
  heightCm,
  weightKg,
  // string first: a missing field is then reported as required, not as an invalid choice
  activityLevel: z.string().pipe(z.enum(ACTIVITY_LEVELS)),
  painRegions: z
    .array(z.enum(PAIN_REGIONS))
    .min(1)
    .refine((items) => new Set(items).size === items.length),
  chronicConditions: itemList,
  redFlags: itemList,
  recentSurgery: z.boolean(),
  traumaHistory: z.boolean(),
});

export type SurveyBody = z.output<typeof surveyBody>;
