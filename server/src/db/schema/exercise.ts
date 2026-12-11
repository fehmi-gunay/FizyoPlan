import {
  bigint,
  boolean,
  check,
  datetime,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { sql } from 'drizzle-orm';
import { user } from './user.js';

export const EXERCISE_REGIONS = ['lower_back', 'neck', 'shoulder', 'knee'] as const;
export const EXERCISE_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type ExerciseDifficulty = (typeof EXERCISE_DIFFICULTIES)[number];
export const EXERCISE_MEASURES = ['reps', 'duration'] as const;
export type ExerciseMeasure = (typeof EXERCISE_MEASURES)[number];

// KAPSAM § 4.1 `Exercise`, split in two so versions are never overwritten (K-16): `Exercise` is the stable identity
// a plan points at, `ExerciseVersion` holds one row per version. The current version of an exercise is its highest
// version; an edit inserts version + 1 with approved = false.
//
// Two flags live on the identity, not on a version, because they must hold for every version of the exercise:
// - `isTestContent`: sample content is never moved to the live database (İP-41). A later edit adds a version, and
//   the new version must not escape the filter.
// - `approvalRemoved` (K-16, K-17): set by "Onayı kaldır", cleared when an expert approves again. While it is set,
//   the exercise is not approved for new plans (readCurrentLibrary) and is locked in existing plans, whichever
//   version the plan uses. A per-version flag cannot say this: a plan on v1 would stay unlocked when v2's approval is
//   removed, and clearing every version's flag would lock the plan forever after a new approval.
export const exercise = mysqlTable('Exercise', {
  id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
  isTestContent: boolean('is_test_content').notNull().default(false),
  approvalRemoved: boolean('approval_removed').notNull().default(false),
  createdAt: datetime('created_at', { fsp: 3 }).notNull(),
});

// Field limits: KAPSAM § 6 (name <= 100, description <= 2000, https video URL). The https rule is checked by the
// writing code (İP-15a); the database keeps `version >= 1` and the unique (exercise, version) pair.
export const exerciseVersion = mysqlTable(
  'ExerciseVersion',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    exerciseId: bigint('exercise_id', { mode: 'number' })
      .notNull()
      .references(() => exercise.id),
    version: int('version').notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    description: varchar('description', { length: 2000 }).notNull(),
    // The step-by-step text
    steps: text('steps').notNull(),
    videoUrl: varchar('video_url', { length: 500 }).notNull(),
    region: mysqlEnum('region', EXERCISE_REGIONS).notNull(),
    difficulty: mysqlEnum('difficulty', EXERCISE_DIFFICULTIES).notNull(),
    // JSON array of chronic-condition keys (ClinicalListItem kind `chronic_condition`)
    contraindications: json('contraindications').$type<string[]>().notNull(),
    setsMin: int('sets_min').notNull(),
    setsMax: int('sets_max').notNull(),
    // KAPSAM § 6, K-8: the sets range and the range of the exercise's own measure are filled; the range of the other
    // measure is NULL (İP-51a).
    repsMin: int('reps_min'),
    repsMax: int('reps_max'),
    // Seconds
    durationMin: int('duration_min'),
    durationMax: int('duration_max'),
    // The measure of the exercise (İP-15a): its own range is filled, the other range is NULL (İP-51a). Existing rows: reps
    measure: mysqlEnum('measure', EXERCISE_MEASURES).notNull().default('reps'),
    approved: boolean('approved').notNull().default(false),
    // RESTRICT: K-24 experts are never deleted and K-16 keeps who approved a version
    approvedBy: bigint('approved_by', { mode: 'number' }).references(() => user.id, { onDelete: 'restrict' }),
    approvedAt: datetime('approved_at', { fsp: 3 }),
    createdBy: bigint('created_by', { mode: 'number' }).references(() => user.id, { onDelete: 'set null' }),
    createdAt: datetime('created_at', { fsp: 3 }).notNull(),
  },
  (table) => [
    uniqueIndex('exercise_version_exercise_version_uq').on(table.exerciseId, table.version),
    index('exercise_version_region_idx').on(table.region),
    check('exercise_version_version_min', sql`${table.version} >= 1`),
  ],
);
