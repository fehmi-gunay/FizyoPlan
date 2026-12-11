import { sql } from 'drizzle-orm';
import { bigint, check, date, datetime, index, int, mysqlEnum, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';
import { exercise } from './exercise.js';
import { healthSurvey } from './survey.js';
import { user } from './user.js';

export const PLAN_STATUSES = ['pending_approval', 'active', 'suspended', 'under_review', 'completed', 'terminated'] as const;
export type PlanStatusValue = (typeof PLAN_STATUSES)[number];
/** Plan states in which the user has an open plan: a new one cannot be requested (K-9). */
export const OPEN_PLAN_STATUSES = ['pending_approval', 'active', 'suspended', 'under_review'] as const;
export const PLAN_GENERATORS = ['ai', 'rule_based'] as const;

// KAPSAM § 4.1 `ExercisePlan`. Points at the survey row it was built from (a survey row is never changed). `startDate`
// and `endDate` are Istanbul calendar days, null until the plan is approved (K-10). `ruleVersion` is the highest
// clinical-rule version in force when the plan was filtered, `promptVersion` the prompt template version (K-8).
// `generator` is `ai` for a plan the AI suggested; `rule_based` is reserved for the fallback of a later package.
export const exercisePlan = mysqlTable(
  'ExercisePlan',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    userId: bigint('user_id', { mode: 'number' })
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    surveyId: bigint('survey_id', { mode: 'number' })
      .notNull()
      .references(() => healthSurvey.id, { onDelete: 'cascade' }),
    status: mysqlEnum('status', PLAN_STATUSES).notNull().default('pending_approval'),
    startDate: date('start_date', { mode: 'string' }),
    endDate: date('end_date', { mode: 'string' }),
    ruleVersion: int('rule_version').notNull(),
    promptVersion: varchar('prompt_version', { length: 50 }).notNull(),
    generator: mysqlEnum('generator', PLAN_GENERATORS).notNull().default('ai'),
    createdAt: datetime('created_at', { fsp: 3 }).notNull(),
  },
  (table) => [index('exercise_plan_user_status_idx').on(table.userId, table.status)],
);

// KAPSAM § 4.1 `PlanExercise`: one exercise on one day. `exerciseVersion` is the version the plan was built with
// (K-16). `done` and `locked` are not columns: done comes from the progress record, locked from `Exercise.approvalRemoved`.
export const planExercise = mysqlTable(
  'PlanExercise',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    planId: bigint('plan_id', { mode: 'number' })
      .notNull()
      .references(() => exercisePlan.id, { onDelete: 'cascade' }),
    exerciseId: bigint('exercise_id', { mode: 'number' })
      .notNull()
      .references(() => exercise.id),
    exerciseVersion: int('exercise_version').notNull(),
    week: int('week').notNull(),
    day: int('day').notNull(),
    sets: int('sets').notNull(),
    // The value of the exercise's own measure; the other one is NULL (İP-51a, K-8)
    reps: int('reps'),
    durationSeconds: int('duration_seconds'),
  },
  (table) => [
    uniqueIndex('plan_exercise_slot_uq').on(table.planId, table.exerciseId, table.week, table.day),
    check('plan_exercise_week_range', sql`${table.week} between 1 and 4`),
    check('plan_exercise_day_range', sql`${table.day} between 1 and 7`),
  ],
);
