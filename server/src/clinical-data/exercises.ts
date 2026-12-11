import { and, asc, countDistinct, desc, eq, inArray, max, sql, type SQL } from 'drizzle-orm';
import { clinicalListItem } from '../db/schema/clinical-list-item.js';
import { exercise, exerciseVersion, type ExerciseMeasure } from '../db/schema/exercise.js';
import { exercisePlan, planExercise } from '../db/schema/plan.js';
import { user } from '../db/schema/user.js';
import { AppError, type VersionConflict } from '../errors/app-error.js';
import type { Db } from './read.js';

// Reads and writes of the exercise library for the panel (İP-15a, KAPSAM § 4.6 K-16, K-17, § 6). An exercise has
// versions; the current one is the highest. An edit inserts version + 1 with approved = false and never changes an
// older row, so plans keep the version they use. "Onayı kaldır" sets `Exercise.approval_removed`, approving clears it.

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type Executor = Db | Tx;
type VersionRow = typeof exerciseVersion.$inferSelect;

export interface Range {
  min: number;
  max: number;
}

/** Form values of a version (already validated by the contract schema). */
export interface ExerciseInput {
  name: string;
  region: VersionRow['region'];
  difficulty: VersionRow['difficulty'];
  description: string;
  steps: string;
  videoUrl: string;
  measure: ExerciseMeasure;
  sets: Range;
  /** The range of the chosen measure; null for the other one (K-8, KAPSAM § 6). */
  reps: Range | null;
  duration: Range | null;
  contraindications: string[];
}

export interface ListFilters {
  q?: string | undefined;
  region?: VersionRow['region'] | undefined;
  difficulty?: VersionRow['difficulty'] | undefined;
  approval: 'all' | 'pending' | 'approved';
  sort: 'name' | 'updatedAt';
  order: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

export interface ExerciseListPage {
  items: {
    id: number;
    name: string;
    region: VersionRow['region'];
    difficulty: VersionRow['difficulty'];
    approved: boolean;
    version: number;
    updatedAt: string;
  }[];
  page: number;
  pageSize: number;
  total: number;
  summary: { total: number; pending: number };
}

interface Person {
  displayName: string;
}

export interface ExerciseDetail {
  id: number;
  version: number;
  currentVersion: number;
  name: string;
  region: VersionRow['region'];
  difficulty: VersionRow['difficulty'];
  description: string;
  steps: string;
  videoUrl: string;
  measure: ExerciseMeasure;
  sets: Range;
  reps: Range | null;
  duration: Range | null;
  contraindications: { key: string; label: string }[];
  approval: { approved: boolean; approvalRemoved: boolean; approvedBy: Person | null; approvedAt: string | null };
  lastApproved: { version: number; approvedBy: Person; approvedAt: string } | null;
  savedBy: Person | null;
  savedAt: string;
  activePlans: { version: number; count: number }[];
}

function toRange(min: number | null, max: number | null): Range | null {
  return min === null || max === null ? null : { min, max };
}

/** SQL for "this exercise's current version row": the version row whose number is the exercise's highest. */
function currentVersionRows(db: Executor) {
  const latest = db
    .select({ exerciseId: exerciseVersion.exerciseId, maxVersion: max(exerciseVersion.version).as('max_version') })
    .from(exerciseVersion)
    .groupBy(exerciseVersion.exerciseId)
    .as('latest');
  return { latest, join: and(eq(exerciseVersion.exerciseId, latest.exerciseId), eq(exerciseVersion.version, latest.maxVersion)) };
}

// DECISION: an exercise whose approval was removed counts as "pending" in the list and its summary — chose to show
// it as needing an expert's action over hiding it from the pending chip because it is not usable in plans; KAPSAM silent.
const effectivelyApproved = sql`(${exerciseVersion.approved} = 1 AND ${exercise.approvalRemoved} = 0)`;

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export function displayName(person: { firstName: string; lastName: string }): string {
  // DECISION: displayName is "first last" — chose it over "title first last" because the User table has no title
  // column and KAPSAM § 4.1 defines none.
  return `${person.firstName} ${person.lastName}`;
}

async function readPerson(db: Executor, userId: number | null): Promise<Person | null> {
  if (userId === null) return null;
  const [row] = await db.select({ firstName: user.firstName, lastName: user.lastName }).from(user).where(eq(user.id, userId)).limit(1);
  return row ? { displayName: displayName(row) } : null;
}

export async function listExercises(db: Db, filters: ListFilters): Promise<ExerciseListPage> {
  const { latest, join } = currentVersionRows(db);
  const conditions: SQL[] = [];
  if (filters.q) // Turkish collation: ı/I and i/İ match as Turkish readers expect, accents ignored
    conditions.push(sql`${exerciseVersion.name} LIKE ${`%${escapeLike(filters.q)}%`} COLLATE utf8mb4_tr_0900_ai_ci`);
  if (filters.region) conditions.push(eq(exerciseVersion.region, filters.region));
  if (filters.difficulty) conditions.push(eq(exerciseVersion.difficulty, filters.difficulty));
  if (filters.approval === 'approved') conditions.push(effectivelyApproved);
  if (filters.approval === 'pending') conditions.push(sql`NOT ${effectivelyApproved}`);
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const direction = filters.order === 'desc' ? desc : asc;
  const sortColumn = filters.sort === 'updatedAt' ? exerciseVersion.createdAt : exerciseVersion.name;

  const base = () =>
    db.select({ n: sql<number>`count(*)`, pending: sql<number>`coalesce(sum(case when ${effectivelyApproved} then 0 else 1 end), 0)` })
      .from(exerciseVersion)
      .innerJoin(latest, join)
      .innerJoin(exercise, eq(exercise.id, exerciseVersion.exerciseId));

  const [{ n: total = 0 } = {}] = await base().where(where);
  const [{ n: libraryTotal = 0, pending = 0 } = {}] = await base();

  const rows = await db
    .select({ row: exerciseVersion, removed: exercise.approvalRemoved })
    .from(exerciseVersion)
    .innerJoin(latest, join)
    .innerJoin(exercise, eq(exercise.id, exerciseVersion.exerciseId))
    .where(where)
    .orderBy(direction(sortColumn), asc(exerciseVersion.exerciseId))
    .limit(filters.pageSize)
    .offset((filters.page - 1) * filters.pageSize);

  return {
    items: rows.map(({ row, removed }) => ({
      id: row.exerciseId,
      name: row.name,
      region: row.region,
      difficulty: row.difficulty,
      approved: row.approved && !removed,
      version: row.version,
      updatedAt: row.createdAt.toISOString(),
    })),
    page: filters.page,
    pageSize: filters.pageSize,
    total: Number(total),
    summary: { total: Number(libraryTotal), pending: Number(pending) },
  };
}

/** Plans using this exercise, per version: active, suspended and under_review plans (K-16, K-17). */
async function readActivePlanCounts(db: Executor, exerciseId: number): Promise<{ version: number; count: number }[]> {
  const rows = await db
    .select({ version: planExercise.exerciseVersion, count: countDistinct(planExercise.planId) })
    .from(planExercise)
    .innerJoin(exercisePlan, eq(exercisePlan.id, planExercise.planId))
    .where(and(eq(planExercise.exerciseId, exerciseId), inArray(exercisePlan.status, ['active', 'suspended', 'under_review'])))
    .groupBy(planExercise.exerciseVersion)
    .orderBy(asc(planExercise.exerciseVersion));
  return rows.map((row) => ({ version: row.version, count: Number(row.count) }));
}

async function toDetail(db: Executor, shown: VersionRow, currentVersion: number, removed: boolean): Promise<ExerciseDetail> {
  const labels = await db
    .select({ key: clinicalListItem.itemKey, label: clinicalListItem.label })
    .from(clinicalListItem)
    .where(eq(clinicalListItem.kind, 'chronic_condition'))
    .orderBy(asc(clinicalListItem.sortOrder), asc(clinicalListItem.id));
  const labelOf = new Map(labels.map((l) => [l.key, l.label]));

  // Newest version that was ever approved, whichever version is shown
  const [lastRow] = await db
    .select()
    .from(exerciseVersion)
    .where(and(eq(exerciseVersion.exerciseId, shown.exerciseId), eq(exerciseVersion.approved, true)))
    .orderBy(desc(exerciseVersion.version))
    .limit(1);

  const approved = shown.approved && !removed;
  let lastApproved: ExerciseDetail['lastApproved'] = null;
  if (lastRow && !(approved && shown.version === currentVersion)) {
    const by = await readPerson(db, lastRow.approvedBy);
    if (by && lastRow.approvedAt) lastApproved = { version: lastRow.version, approvedBy: by, approvedAt: lastRow.approvedAt.toISOString() };
  }

  return {
    id: shown.exerciseId,
    version: shown.version,
    currentVersion,
    name: shown.name,
    region: shown.region,
    difficulty: shown.difficulty,
    description: shown.description,
    steps: shown.steps,
    videoUrl: shown.videoUrl,
    measure: shown.measure,
    sets: { min: shown.setsMin, max: shown.setsMax },
    reps: toRange(shown.repsMin, shown.repsMax),
    duration: toRange(shown.durationMin, shown.durationMax),
    // An unknown key (list changed since) is kept with its key as label rather than dropped silently
    contraindications: shown.contraindications.map((key) => ({ key, label: labelOf.get(key) ?? key })),
    approval: {
      approved,
      approvalRemoved: removed,
      approvedBy: await readPerson(db, shown.approvedBy),
      approvedAt: shown.approvedAt ? shown.approvedAt.toISOString() : null,
    },
    lastApproved,
    savedBy: await readPerson(db, shown.createdBy),
    savedAt: shown.createdAt.toISOString(),
    activePlans: await readActivePlanCounts(db, shown.exerciseId),
  };
}

/** `version` undefined = the current one. Null when the exercise or the version does not exist. */
export async function readExerciseDetail(db: Executor, exerciseId: number, version?: number): Promise<ExerciseDetail | null> {
  const [head] = await db.select().from(exercise).where(eq(exercise.id, exerciseId)).limit(1);
  if (!head) return null;
  const [current] = await db
    .select()
    .from(exerciseVersion)
    .where(eq(exerciseVersion.exerciseId, exerciseId))
    .orderBy(desc(exerciseVersion.version))
    .limit(1);
  if (!current) return null;
  let shown = current;
  if (version !== undefined && version !== current.version) {
    const [older] = await db
      .select()
      .from(exerciseVersion)
      .where(and(eq(exerciseVersion.exerciseId, exerciseId), eq(exerciseVersion.version, version)))
      .limit(1);
    if (!older) return null;
    shown = older;
  }
  return toDetail(db, shown, current.version, head.approvalRemoved);
}

/** The keys of the chronic-condition list (K-18); a contraindication outside it is refused. */
async function assertKnownContraindications(db: Executor, keys: readonly string[]): Promise<void> {
  if (keys.length === 0) return;
  const known = await db.select({ key: clinicalListItem.itemKey }).from(clinicalListItem).where(eq(clinicalListItem.kind, 'chronic_condition'));
  const set = new Set(known.map((k) => k.key));
  if (keys.some((key) => !set.has(key))) {
    throw new AppError('ERR_INVALID_INPUT', { fields: { contraindications: 'invalid' } });
  }
}

function versionValues(input: ExerciseInput, exerciseId: number, version: number, userId: number, now: Date) {
  return {
    exerciseId,
    version,
    name: input.name,
    description: input.description,
    steps: input.steps,
    videoUrl: input.videoUrl,
    region: input.region,
    difficulty: input.difficulty,
    contraindications: input.contraindications,
    setsMin: input.sets.min,
    setsMax: input.sets.max,
    repsMin: input.reps?.min ?? null,
    repsMax: input.reps?.max ?? null,
    durationMin: input.duration?.min ?? null,
    durationMax: input.duration?.max ?? null,
    measure: input.measure,
    // K-16: every new or edited version awaits an expert's approval, whatever the caller sent
    approved: false,
    approvedBy: null,
    approvedAt: null,
    createdBy: userId,
    createdAt: now,
  };
}

/** Locks the exercise row so two saves or approvals of one exercise run one after the other. */
async function lockExercise(tx: Tx, exerciseId: number) {
  const [head] = await tx.select().from(exercise).where(eq(exercise.id, exerciseId)).for('update').limit(1);
  if (!head) throw new AppError('ERR_NOT_FOUND');
  const [current] = await tx
    .select()
    .from(exerciseVersion)
    .where(eq(exerciseVersion.exerciseId, exerciseId))
    .orderBy(desc(exerciseVersion.version))
    .limit(1);
  if (!current) throw new AppError('ERR_NOT_FOUND');
  return { head, current };
}

async function conflictOf(tx: Tx, current: VersionRow): Promise<AppError> {
  const conflict: VersionConflict = {
    currentVersion: current.version,
    savedBy: await readPerson(tx, current.createdBy),
    savedAt: current.createdAt.toISOString(),
  };
  return new AppError('ERR_VERSION_CONFLICT', { conflict });
}

/** A new exercise: version 1, unapproved (K-16). */
export async function createExercise(db: Db, input: ExerciseInput, userId: number, now: Date): Promise<ExerciseDetail> {
  const id = await db.transaction(async (tx) => {
    await assertKnownContraindications(tx, input.contraindications);
    const [created] = await tx.insert(exercise).values({ createdAt: now }).$returningId();
    await tx.insert(exerciseVersion).values(versionValues(input, created!.id, 1, userId, now));
    return created!.id;
  });
  return (await readExerciseDetail(db, id))!;
}

/** An edit: the next version, unapproved, when `baseVersion` is the current one (K-16); else ERR_VERSION_CONFLICT. */
export async function saveExerciseVersion(
  db: Db,
  exerciseId: number,
  input: ExerciseInput,
  baseVersion: number,
  userId: number,
  now: Date,
): Promise<ExerciseDetail> {
  await db.transaction(async (tx) => {
    const { current } = await lockExercise(tx, exerciseId);
    if (current.version !== baseVersion) throw await conflictOf(tx, current);
    await assertKnownContraindications(tx, input.contraindications);
    await tx.insert(exerciseVersion).values(versionValues(input, exerciseId, current.version + 1, userId, now));
  });
  return (await readExerciseDetail(db, exerciseId))!;
}

/** "Onayla" (expert only, checked by the router): approves the current version, clears "approval removed" (K-16, K-17). */
export async function approveExercise(
  db: Db,
  exerciseId: number,
  baseVersion: number,
  expertId: number,
  now: Date,
): Promise<ExerciseDetail> {
  await db.transaction(async (tx) => {
    const { head, current } = await lockExercise(tx, exerciseId);
    if (current.version !== baseVersion) throw await conflictOf(tx, current);
    if (current.approved && !head.approvalRemoved) throw new AppError('ERR_INVALID_STATE');
    await tx
      .update(exerciseVersion)
      .set({ approved: true, approvedBy: expertId, approvedAt: now })
      .where(eq(exerciseVersion.id, current.id));
    await tx.update(exercise).set({ approvalRemoved: false }).where(eq(exercise.id, exerciseId));
  });
  return (await readExerciseDetail(db, exerciseId))!;
}

/** "Onayı kaldır" (expert only): the exercise leaves new plans and is locked in existing ones (K-17). */
export async function removeExerciseApproval(db: Db, exerciseId: number): Promise<ExerciseDetail> {
  await db.transaction(async (tx) => {
    const { head } = await lockExercise(tx, exerciseId);
    const [everApproved] = await tx
      .select({ id: exerciseVersion.id })
      .from(exerciseVersion)
      .where(and(eq(exerciseVersion.exerciseId, exerciseId), eq(exerciseVersion.approved, true)))
      .limit(1);
    if (!everApproved || head.approvalRemoved) throw new AppError('ERR_INVALID_STATE');
    await tx.update(exercise).set({ approvalRemoved: true }).where(eq(exercise.id, exerciseId));
  });
  return (await readExerciseDetail(db, exerciseId))!;
}
