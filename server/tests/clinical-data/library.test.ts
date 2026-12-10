import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  readClinicalRules,
  readCurrentLibrary,
  readExerciseVersions,
  readListItems,
  readLockedExerciseIds,
} from '../../src/clinical-data/index.js';
import { clinicalListItem } from '../../src/db/schema/clinical-list-item.js';
import { clinicalRule } from '../../src/db/schema/clinical-rule.js';
import { exercise, exerciseVersion } from '../../src/db/schema/exercise.js';
import { clearTables, closeTestDb, db } from '../helpers/test-db.js';

// KAPSAM K-7, K-8, K-16, K-17: the library given to the clinical core holds only the highest version of each
// exercise; an unapproved newest version means the exercise is not approved and never falls back to an older one.

const NOW = new Date('2027-03-15T10:00:00Z');

async function clearAll(): Promise<void> {
  await clearTables(exerciseVersion, exercise, clinicalRule, clinicalListItem);
}

beforeEach(clearAll);
afterAll(async () => {
  await clearAll();
  await closeTestDb();
});

async function addExercise(versions: { approved: boolean; name?: string; setsMax?: number }[]): Promise<number> {
  const [created] = await db.insert(exercise).values({ createdAt: NOW }).$returningId();
  const exerciseId = created!.id;
  for (const [index, v] of versions.entries()) {
    await db.insert(exerciseVersion).values({
      exerciseId,
      version: index + 1,
      name: v.name ?? `Test ${exerciseId}`,
      description: 'd',
      steps: 's',
      videoUrl: 'https://example.com/v',
      region: 'neck',
      difficulty: 'easy',
      contraindications: [],
      setsMin: 1,
      setsMax: v.setsMax ?? 2,
      repsMin: 1,
      repsMax: 10,
      durationMin: 0,
      durationMax: 0,
      approved: v.approved,
      createdAt: NOW,
    });
  }
  return exerciseId;
}

describe('readCurrentLibrary', () => {
  it('takes only the highest version of each exercise', async () => {
    const id = await addExercise([
      { approved: true, setsMax: 2 },
      { approved: true, setsMax: 3 },
    ]);

    const library = await readCurrentLibrary(db);

    expect(library).toHaveLength(1);
    expect(library[0]).toMatchObject({ id, version: 2, approved: true, setsMax: 3 });
  });

  it('K-16: an unapproved newest version makes the exercise unapproved, it never falls back to the older approved one', async () => {
    const id = await addExercise([{ approved: true }, { approved: false }]);

    const library = await readCurrentLibrary(db);

    expect(library).toHaveLength(1);
    expect(library[0]).toMatchObject({ id, version: 2, approved: false });
  });

  it('keeps separate exercises separate', async () => {
    await addExercise([{ approved: true }]);
    await addExercise([{ approved: false }]);

    const library = await readCurrentLibrary(db);

    expect(library.map((e) => e.approved).sort()).toEqual([false, true]);
  });
});

describe('K-17 approval removed (identity level)', () => {
  it('an exercise with approval removed is not approved in the library even if its current version is approved', async () => {
    const id = await addExercise([{ approved: true }]);
    await db.update(exercise).set({ approvalRemoved: true }).where(eq(exercise.id, id));

    const library = await readCurrentLibrary(db);

    expect(library[0]).toMatchObject({ id, version: 1, approved: false });
  });

  it('a plan on an older version is locked when approval is removed, whatever the versions say', async () => {
    const id = await addExercise([{ approved: true }, { approved: true }]);
    await db.update(exercise).set({ approvalRemoved: true }).where(eq(exercise.id, id));

    const [v1] = await readExerciseVersions(db, [{ exerciseId: id, version: 1 }]);

    expect(v1).toMatchObject({ approved: false, locked: true });
    expect(await readLockedExerciseIds(db, [id])).toEqual(new Set([id]));
  });

  it('approving again (flag cleared) unlocks the plan version without touching versions', async () => {
    const id = await addExercise([{ approved: true }, { approved: true }]);
    await db.update(exercise).set({ approvalRemoved: true }).where(eq(exercise.id, id));
    await db.update(exercise).set({ approvalRemoved: false }).where(eq(exercise.id, id));

    const [v1] = await readExerciseVersions(db, [{ exerciseId: id, version: 1 }]);

    expect(v1).toMatchObject({ approved: true, locked: false });
    expect(await readLockedExerciseIds(db, [id])).toEqual(new Set());
  });

  it('K-16: an older version stays unlocked while the newer version awaits approval', async () => {
    const id = await addExercise([{ approved: true }, { approved: false }]);

    const [v1] = await readExerciseVersions(db, [{ exerciseId: id, version: 1 }]);

    expect(v1).toMatchObject({ approved: true, locked: false });
  });
});

describe('readExerciseVersions', () => {
  it('returns exactly the requested (exercise, version) pairs with their own data', async () => {
    const a = await addExercise([
      { approved: true, name: 'A1' },
      { approved: false, name: 'A2' },
    ]);
    const b = await addExercise([{ approved: true, name: 'B1' }]);

    const rows = await readExerciseVersions(db, [
      { exerciseId: a, version: 1 },
      { exerciseId: b, version: 1 },
    ]);

    expect(rows.map((r) => [r.id, r.version, r.name, r.approved]).sort()).toEqual(
      [
        [a, 1, 'A1', true],
        [b, 1, 'B1', true],
      ].sort(),
    );
  });

  it('returns nothing for an empty request', async () => {
    expect(await readExerciseVersions(db, [])).toEqual([]);
  });
});

describe('readClinicalRules', () => {
  it('returns draft and approved rules in the clinical core shape', async () => {
    await db.insert(clinicalRule).values([
      { ruleKey: 'red_flag.x', type: 'red_flag', description: 'a', condition: { symptom: 'x' }, constraint: {}, status: 'draft', createdAt: NOW },
      {
        ruleKey: 'threshold.default',
        type: 'threshold',
        description: 'b',
        condition: {},
        constraint: { painThreshold: 7, difficultyThreshold: 9 },
        status: 'approved',
        createdAt: NOW,
      },
    ]);

    const rules = await readClinicalRules(db);

    expect(rules.map((r) => [r.type, r.version])).toEqual([
      ['red_flag', 1],
      ['threshold', 1],
    ]);
    expect(rules[0]!.condition).toEqual({ symptom: 'x' });
  });
});

describe('readClinicalRules versions', () => {
  it('returns only the highest version of each rule key; an older version is not returned', async () => {
    await db.insert(clinicalRule).values([
      {
        ruleKey: 'threshold.default',
        type: 'threshold',
        description: 'old',
        condition: {},
        constraint: { painThreshold: 9, difficultyThreshold: 9 },
        version: 1,
        createdAt: NOW,
      },
      {
        ruleKey: 'threshold.default',
        type: 'threshold',
        description: 'new',
        condition: {},
        constraint: { painThreshold: 6, difficultyThreshold: 8 },
        version: 2,
        createdAt: NOW,
      },
      { ruleKey: 'red_flag.x', type: 'red_flag', description: 'r', condition: { symptom: 'x' }, constraint: {}, createdAt: NOW },
    ]);

    const rules = await readClinicalRules(db);

    expect(rules.map((r) => [r.type, r.version])).toEqual([
      ['threshold', 2],
      ['red_flag', 1],
    ]);
    expect(rules[0]!.constraint).toEqual({ painThreshold: 6, difficultyThreshold: 8 });
  });
});

describe('readClinicalRules in force (K-18)', () => {
  const threshold = (version: number, status: 'draft' | 'approved', pain: number) => ({
    ruleKey: 'threshold.default',
    type: 'threshold' as const,
    description: `v${version}`,
    condition: {},
    constraint: { painThreshold: pain, difficultyThreshold: 9 },
    version,
    status,
    createdAt: NOW,
  });

  it('an approved version beats a newer draft', async () => {
    await db.insert(clinicalRule).values([threshold(1, 'approved', 7), threshold(2, 'draft', 3)]);
    const rules = await readClinicalRules(db);
    expect(rules.map((r) => r.version)).toEqual([1]);
    expect(rules[0]!.constraint).toEqual({ painThreshold: 7, difficultyThreshold: 9 });
  });

  it('the newest approved version wins over an older approved one and a newer draft', async () => {
    await db.insert(clinicalRule).values([
      threshold(1, 'approved', 7),
      threshold(2, 'approved', 6),
      threshold(3, 'draft', 2),
    ]);
    expect((await readClinicalRules(db)).map((r) => r.version)).toEqual([2]);
  });

  it('the newest draft is used while no version is approved', async () => {
    await db.insert(clinicalRule).values([threshold(1, 'draft', 7), threshold(2, 'draft', 5)]);
    expect((await readClinicalRules(db)).map((r) => r.version)).toEqual([2]);
  });
});

describe('readListItems', () => {
  it('returns the items of one kind ordered by sort order', async () => {
    await db.insert(clinicalListItem).values([
      { kind: 'chronic_condition', itemKey: 'b', label: 'B', sortOrder: 2, createdAt: NOW },
      { kind: 'chronic_condition', itemKey: 'a', label: 'A', sortOrder: 1, createdAt: NOW },
      { kind: 'red_flag', itemKey: 'r', label: 'R', sortOrder: 1, createdAt: NOW },
    ]);

    expect(await readListItems(db, 'chronic_condition')).toEqual([
      { key: 'a', label: 'A', status: 'draft' },
      { key: 'b', label: 'B', status: 'draft' },
    ]);
    expect(await readListItems(db, 'red_flag')).toEqual([{ key: 'r', label: 'R', status: 'draft' }]);
  });
});
