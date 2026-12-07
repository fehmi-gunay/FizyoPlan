import { and, asc, eq, max, or } from 'drizzle-orm';
import type { MySql2Database } from 'drizzle-orm/mysql2';
import { clinicalListItem, type ClinicalListKind } from '../db/schema/clinical-list-item.js';
import { clinicalRule } from '../db/schema/clinical-rule.js';
import { exerciseVersion } from '../db/schema/exercise.js';
import type { ClinicalRule, Exercise } from '../domain/clinical/index.js';
import { toClinicalExercise, toClinicalRule, toListEntry, type ListEntry } from './mapping.js';

export type Db = MySql2Database<Record<string, unknown>>;

/**
 * The library for K-7 / K-8 (new plans): only the highest version of each exercise, with that version's own approved
 * flag. An unapproved newest version means the exercise is not approved; it never falls back to an older approved
 * version (K-16, K-17).
 */
export async function readCurrentLibrary(db: Db): Promise<Exercise[]> {
  const latest = db
    .select({ exerciseId: exerciseVersion.exerciseId, maxVersion: max(exerciseVersion.version).as('max_version') })
    .from(exerciseVersion)
    .groupBy(exerciseVersion.exerciseId)
    .as('latest');
  const rows = await db
    .select({ row: exerciseVersion })
    .from(exerciseVersion)
    .innerJoin(
      latest,
      and(eq(exerciseVersion.exerciseId, latest.exerciseId), eq(exerciseVersion.version, latest.maxVersion)),
    )
    .orderBy(asc(exerciseVersion.exerciseId));
  return rows.map((r) => toClinicalExercise(r.row));
}

/** A stored version with the fields a plan page shows besides the clinical ones. */
export interface ExerciseVersionDetail extends Exercise {
  name: string;
  description: string;
  steps: string;
  videoUrl: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

/** The exact (exercise id, version) pairs asked for (what a plan used, K-14, K-16), whatever their approval. */
export async function readExerciseVersions(
  db: Db,
  refs: readonly { exerciseId: number; version: number }[],
): Promise<ExerciseVersionDetail[]> {
  if (refs.length === 0) return [];
  const rows = await db
    .select()
    .from(exerciseVersion)
    .where(or(...refs.map((ref) => and(eq(exerciseVersion.exerciseId, ref.exerciseId), eq(exerciseVersion.version, ref.version)))))
    .orderBy(asc(exerciseVersion.exerciseId), asc(exerciseVersion.version));
  return rows.map((row) => ({
    ...toClinicalExercise(row),
    name: row.name,
    description: row.description,
    steps: row.steps,
    videoUrl: row.videoUrl,
    difficulty: row.difficulty,
  }));
}

/** Every clinical rule, draft and approved: drafts are the only rules until the specialist approves (KAPSAM § 7). */
export async function readClinicalRules(db: Db): Promise<ClinicalRule[]> {
  const rows = await db.select().from(clinicalRule).orderBy(asc(clinicalRule.id));
  return rows.map(toClinicalRule);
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
