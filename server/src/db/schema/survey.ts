import { bigint, boolean, datetime, decimal, index, int, json, mysqlEnum, mysqlTable } from 'drizzle-orm/mysql-core';
import { user } from './user.js';

export const ACTIVITY_LEVELS = ['low', 'medium', 'high'] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];
export const PAIN_REGIONS = ['lower_back', 'neck', 'shoulder', 'knee'] as const;
export type PainRegion = (typeof PAIN_REGIONS)[number];

// KAPSAM § 4.1 `HealthSurvey`: each update is a new row, the newest row of a user is the current survey. `age` is the
// age on the day of saving (from the birth date, never typed). Chronic conditions and red flags hold the stable
// `itemKey`s of the specialist lists; "none" is an empty array. Plans point at the row they were built from, so a row
// is never changed after it is saved. Health data: never logged (K-26). Times are UTC.
export const healthSurvey = mysqlTable(
  'HealthSurvey',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    userId: bigint('user_id', { mode: 'number' })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    age: int('age').notNull(),
    heightCm: int('height_cm').notNull(),
    weightKg: decimal('weight_kg', { precision: 4, scale: 1, mode: 'number' }).notNull(),
    activityLevel: mysqlEnum('activity_level', ACTIVITY_LEVELS).notNull(),
    painRegions: json('pain_regions').$type<PainRegion[]>().notNull(),
    chronicConditions: json('chronic_conditions').$type<string[]>().notNull(),
    redFlags: json('red_flags').$type<string[]>().notNull(),
    recentSurgery: boolean('recent_surgery').notNull(),
    traumaHistory: boolean('trauma_history').notNull(),
    createdAt: datetime('created_at', { fsp: 3 }).notNull(),
  },
  (table) => [index('health_survey_user_created_idx').on(table.userId, table.createdAt, table.id)],
);
