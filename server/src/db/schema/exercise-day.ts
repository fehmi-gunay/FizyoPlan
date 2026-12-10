import { sql } from 'drizzle-orm';
import { bigint, boolean, check, datetime, int, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';
import { exercisePlan, planExercise } from './plan.js';

// KAPSAM § 4.1 `ProgressRecord`: one row per exercise marked done, saved together with its `Feedback` (K-12). The unique
// `plan_exercise_id` is the database side of "only once". `suspendedPlan` is true on the record whose feedback crossed a
// threshold and suspended the plan (K-13): it is the suspension record (time = `recordedAt`) that the today page shows
// and that reassessment (K-14, İP-24a) reads as the feedback that suspended the plan.
export const progressRecord = mysqlTable(
  'ProgressRecord',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    planId: bigint('plan_id', { mode: 'number' })
      .notNull()
      .references(() => exercisePlan.id, { onDelete: 'cascade' }),
    planExerciseId: bigint('plan_exercise_id', { mode: 'number' })
      .notNull()
      .references(() => planExercise.id, { onDelete: 'cascade' }),
    recordedAt: datetime('recorded_at', { fsp: 3 }).notNull(),
    done: boolean('done').notNull().default(true),
    suspendedPlan: boolean('suspended_plan').notNull().default(false),
    // The thresholds (θa, θz) in force when this record suspended the plan, so the reasons shown later are the ones at
    // that time (the rule may change). Null unless `suspendedPlan`, and null when the rule could not be read (K-13).
    suspendPainThreshold: int('suspend_pain_threshold'),
    suspendDifficultyThreshold: int('suspend_difficulty_threshold'),
  },
  (table) => [uniqueIndex('progress_record_plan_exercise_uq').on(table.planExerciseId)],
);

// KAPSAM § 4.1 `Feedback`: pain and difficulty 0-10 (K-12), note at most 500 characters (§ 6). The note is health data:
// never logged (K-26).
export const feedback = mysqlTable(
  'Feedback',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    planId: bigint('plan_id', { mode: 'number' })
      .notNull()
      .references(() => exercisePlan.id, { onDelete: 'cascade' }),
    planExerciseId: bigint('plan_exercise_id', { mode: 'number' })
      .notNull()
      .references(() => planExercise.id, { onDelete: 'cascade' }),
    recordedAt: datetime('recorded_at', { fsp: 3 }).notNull(),
    pain: int('pain').notNull(),
    difficulty: int('difficulty').notNull(),
    note: varchar('note', { length: 500 }),
  },
  (table) => [
    uniqueIndex('feedback_plan_exercise_uq').on(table.planExerciseId),
    check('feedback_pain_range', sql`${table.pain} between 0 and 10`),
    check('feedback_difficulty_range', sql`${table.difficulty} between 0 and 10`),
  ],
);
