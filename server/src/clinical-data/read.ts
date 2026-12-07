import { and, asc, eq, inArray, max, or } from 'drizzle-orm';
import type { MySql2Database } from 'drizzle-orm/mysql2';
import { clinicalListItem, type ClinicalListKind } from '../db/schema/clinical-list-item.js';
import { clinicalRule } from '../db/schema/clinical-rule.js';
import { exercise, exerciseVersion } from '../db/schema/exercise.js';
import type { ClinicalRule, Exercise } from '../domain/clinical/index.js';
import { toClinicalExercise, toClinicalRule, toListEntry, type ListEntry } from './mapping.js';

export type Db = MySql2Database<Record<string, unknown>>;

/**
 * The library for K-7 / K-8 (new plans): only the highest version of each exercise. It is approved only when that
 * version's own flag is set and approval was not removed (K-16, K-17): an unapproved newest version never falls back
 * to an older approved version, and "Onayı kaldır" holds for every version.
 */
export async function readCurrentLibrary(db: Db): Promise<Exercise[]> {
  const latest = db
    .select({ exerciseId: exerciseVersion.exerciseId, maxVersion: max(exerciseVersion.version).as('max_version') })
    .from(exerciseVersion)
    .groupBy(exerciseVersion.exerciseId)
    .as('latest');
  const rows = await db
    .select({ row: exerciseVersion, approvalRemoved: exercise.approvalRemoved })
    .from(exerciseVersion)
    .innerJoin(
      latest,
      and(eq(exerciseVersion.exerciseId, latest.exerciseId), eq(exerciseVersion.version, latest.maxVersion)),
    )
    .innerJoin(exercise, eq(exercise.id, exerciseVersion.exerciseId))
    .orderBy(asc(exerciseVersion.exerciseId));
  return rows.map((r) => ({
    ...toClinicalExercise(r.row),
    approved: r.row.approved && !r.approvalRemoved,
  }));
}

/**
 * The exercise ids (of those given) whose approval was removed. K-17: such an exercise is locked in existing plans,
 * whichever version the plan uses; `PlanExercise.locked` (İP-23a) is built from this.
 */
export async function readLockedExerciseIds(db: Db, exerciseIds: readonly number[]): Promise<Set<number>> {
  if (exerciseIds.length === 0) return new Set();
  const rows = await db
    .select({ id: exercise.id })
    .from(exercise)
    .where(and(inArray(exercise.id, [...exerciseIds]), eq(exercise.approvalRemoved, true)));
  return new Set(rows.map((r) => r.id));
}

/** A stored version with the fields a plan page shows besides the clinical ones. */
export interface ExerciseVersionDetail extends Exercise {
  name: string;
  description: string;
  steps: string;
  videoUrl: string;
  difficulty: 'easy' | 'medium' | 'hard';
  /** True while approval is removed (K-17); `approved` is false then too. */
  locked: boolean;
}

/**
 * The exact (exercise id, version) pairs asked for (what a plan used, K-14, K-16). The version's own approval is kept
 * (a plan on v1 stays unlocked while v2 awaits approval), but `approved` is false and `locked` true while the exercise's
 * approval is removed (K-17).
 */
export async function readExerciseVersions(
  db: Db,
  refs: readonly { exerciseId: number; version: number }[],
): Promise<ExerciseVersionDetail[]> {
  if (refs.length === 0) return [];
  const rows = await db
    .select({ row: exerciseVersion, approvalRemoved: exercise.approvalRemoved })
    .from(exerciseVersion)
    .innerJoin(exercise, eq(exercise.id, exerciseVersion.exerciseId))
    .where(
      or(...refs.map((ref) => and(eq(exerciseVersion.exerciseId, ref.exerciseId), eq(exerciseVersion.version, ref.version)))),
    )
    .orderBy(asc(exerciseVersion.exerciseId), asc(exerciseVersion.version));
  return rows.map(({ row, approvalRemoved }) => ({
    ...toClinicalExercise(row),
    approved: row.approved && !approvalRemoved,
    locked: approvalRemoved,
    name: row.name,
    description: row.description,
    steps: row.steps,
    videoUrl: row.videoUrl,
    difficulty: row.difficulty,
  }));
}

/**
 * The clinical rules in force: the highest version of each rule key, draft and approved (drafts are the only rules
 * until the specialist approves, KAPSAM § 7). An older version of a rule is never returned.
 */
export async function readClinicalRules(db: Db): Promise<ClinicalRule[]> {
  const latest = db
    .select({ ruleKey: clinicalRule.ruleKey, maxVersion: max(clinicalRule.version).as('max_version') })
    .from(clinicalRule)
    .groupBy(clinicalRule.ruleKey)
    .as('latest');
  const rows = await db
    .select({ row: clinicalRule })
    .from(clinicalRule)
    .innerJoin(latest, and(eq(clinicalRule.ruleKey, latest.ruleKey), eq(clinicalRule.version, latest.maxVersion)))
    .orderBy(asc(clinicalRule.id));
  return rows.map((r) => toClinicalRule(r.row));
}

/** The specialist list of one kind (survey options), in display order. */
export async function readListItems(db: Db, kind: ClinicalListKind): Promise<ListEntry[]> {
  const rows = await db
    .select()
    .from(clinicalListItem)
    .where(eq(clinicalListItem.kind, kind))
    .orderBy(asc(clinicalListItem.sortOrder), asc(clinicalListItem.id));
  return rows.map(toListEntry);
}
