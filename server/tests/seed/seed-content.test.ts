import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { assertSeedConfirmed, seedAccounts } from '../../src/db/seed-accounts.js';
import { seedContent } from '../../src/db/seed-content-core.js';
import { CHRONIC_CONDITIONS, RED_FLAGS } from '../../src/db/seed-content-data.js';
import { clinicalListItem } from '../../src/db/schema/clinical-list-item.js';
import { clinicalRule } from '../../src/db/schema/clinical-rule.js';
import { exercise, exerciseVersion } from '../../src/db/schema/exercise.js';
import { user } from '../../src/db/schema/user.js';
import { readThresholds } from '../../src/domain/clinical/rule-data.js';
import { makeTestCredential, resetAuthTables } from '../helpers/auth-app.js';
import { clearTables, closeTestDb, db } from '../helpers/test-db.js';

// KAPSAM § 7, K-18: the content seed adds draft lists and rules and approved test exercises, only adds, never
// changes, and a second run writes nothing.

const NOW = new Date('2027-03-15T10:00:00Z');
const EXPERT_EMAIL = 'expert@example.com';

async function clearAll(): Promise<void> {
  await clearTables(exerciseVersion, exercise, clinicalRule, clinicalListItem);
  await resetAuthTables();
}

async function createStaff(): Promise<void> {
  await seedAccounts(
    db,
    {
      admin: { email: 'admin@example.com', credential: makeTestCredential() },
      expert: { email: EXPERT_EMAIL, credential: makeTestCredential() },
    },
    NOW,
  );
}

async function snapshot() {
  return {
    items: await db.select().from(clinicalListItem).orderBy(clinicalListItem.id),
    rules: await db.select().from(clinicalRule).orderBy(clinicalRule.id),
    exercises: await db.select().from(exercise).orderBy(exercise.id),
    versions: await db.select().from(exerciseVersion).orderBy(exerciseVersion.id),
  };
}

beforeEach(async () => {
  await clearAll();
  await createStaff();
});
afterAll(async () => {
  await clearAll();
  await closeTestDb();
});

describe('assertSeedConfirmed (shared with the content seed)', () => {
  it('refuses without SEED_CONFIRM=yes', () => {
    expect(() => assertSeedConfirmed({})).toThrow();
    expect(() => assertSeedConfirmed({ SEED_CONFIRM: 'no' })).toThrow();
    expect(() => assertSeedConfirmed({ SEED_CONFIRM: 'yes' })).not.toThrow();
  });
});

describe('seedContent', () => {
  it('K-18: marks every list item and every rule draft', async () => {
    await seedContent(db, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: true });

    const { items, rules } = await snapshot();
    expect(items.length).toBe(CHRONIC_CONDITIONS.length + RED_FLAGS.length);
    expect(items.every((i) => i.status === 'draft')).toBe(true);
    expect(rules.length).toBe(RED_FLAGS.length + 1);
    expect(rules.every((r) => r.status === 'draft' && r.version === 1)).toBe(true);
  });

  it('seeds the lists in the design order, the thresholds 7 and 9 and no intensity_limit rule', async () => {
    await seedContent(db, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: true });

    const { items, rules } = await snapshot();
    expect(items.filter((i) => i.kind === 'chronic_condition').map((i) => i.label)).toEqual([
      'Bel fıtığı',
      'Boyun fıtığı',
      'Kemik erimesi (osteoporoz)',
      'Romatoid artrit',
    ]);
    expect(items.filter((i) => i.kind === 'red_flag').map((i) => i.label)).toEqual([
      'Kasık bölgesinde uyuşma',
      'İdrar ya da dışkı kontrolünde sorun',
      'Açıklanamayan kilo kaybı',
      'Ağrıyla birlikte ateş',
      'Geceleri geçmeyen ağrı',
      'Bacaklarda giderek artan güçsüzlük',
    ]);
    const clinicalRules = rules.map((r) => ({ id: r.id, type: r.type, version: r.version, condition: r.condition, constraint: r.constraint }));
    expect(readThresholds(clinicalRules)).toEqual({ painThreshold: 7, difficultyThreshold: 9 });
    expect(rules.some((r) => r.type === 'intensity_limit')).toBe(false);
  });

  it('marks every exercise as test content, version 1, approved by the seeded expert with an approval time', async () => {
    await seedContent(db, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: true });

    const { versions, exercises } = await snapshot();
    const [expert] = await db.select({ id: user.id }).from(user).where(eq(user.email, EXPERT_EMAIL));
    expect(versions.length).toBeGreaterThanOrEqual(20);
    expect(exercises.length).toBe(versions.length);
    // The mark is on the identity row, so a later edited version is covered too (İP-41)
    expect(exercises.every((e) => e.isTestContent && !e.approvalRemoved)).toBe(true);
    for (const v of versions) {
      expect(v.version).toBe(1);
      expect(v.approved).toBe(true);
      expect(v.approvedBy).toBe(expert!.id);
      expect(v.approvedAt).not.toBeNull();
    }
    expect(new Set(versions.map((v) => v.region))).toEqual(new Set(['lower_back', 'neck', 'shoulder', 'knee']));
  });

  it('keeps every exercise inside the KAPSAM § 6 limits', async () => {
    await seedContent(db, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: true });

    const { versions } = await snapshot();
    for (const v of versions) {
      expect(v.name.length).toBeLessThanOrEqual(100);
      expect(v.description.length).toBeLessThanOrEqual(2000);
      expect(v.videoUrl).toMatch(/^\/videolar\/[a-z0-9]+(-[a-z0-9]+)*\.mp4$/);
      expect(v.setsMin).toBeGreaterThanOrEqual(1);
      expect(v.setsMin).toBeLessThanOrEqual(v.setsMax);
      // K-8, KAPSAM § 6: only the range of the exercise's own measure is filled, the other one is empty
      const own = v.measure === 'reps' ? [v.repsMin, v.repsMax, v.durationMin, v.durationMax] : [v.durationMin, v.durationMax, v.repsMin, v.repsMax];
      expect(own[0]).toBeGreaterThanOrEqual(1);
      expect(own[0]!).toBeLessThanOrEqual(own[1]!);
      expect(own[2]).toBeNull();
      expect(own[3]).toBeNull();
    }
  });

  it('every contraindication and red-flag key used exists in the lists, and each red flag has a rule', async () => {
    await seedContent(db, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: true });

    const { items, rules, versions } = await snapshot();
    const chronic = new Set(items.filter((i) => i.kind === 'chronic_condition').map((i) => i.itemKey));
    const redFlags = new Set(items.filter((i) => i.kind === 'red_flag').map((i) => i.itemKey));
    for (const v of versions) {
      for (const key of v.contraindications) expect(chronic.has(key)).toBe(true);
    }
    const symptoms = rules
      .filter((r) => r.type === 'red_flag')
      .map((r) => (r.condition as { symptom: string }).symptom);
    for (const symptom of symptoms) expect(redFlags.has(symptom)).toBe(true);
    expect(new Set(symptoms)).toEqual(redFlags);
    // Köprü kurma: contraindicated with Bel fıtığı (sets 2-3, reps 8-15)
    const bridge = versions.find((v) => v.name === 'Köprü kurma');
    expect(bridge).toMatchObject({ contraindications: ['lumbar_disc_herniation'], setsMin: 2, setsMax: 3, repsMin: 8, repsMax: 15 });
  });

  it('a second run writes nothing', async () => {
    const first = await seedContent(db, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: true });
    const before = await snapshot();

    const second = await seedContent(db, { expertEmail: EXPERT_EMAIL, now: new Date('2027-04-01T00:00:00Z'), includeTestExercises: true });

    expect(first.exercises).toBeGreaterThan(0);
    expect(second.exercisesSkipped).toBe(false);
    expect(second).toMatchObject({ listItems: 0, rules: 0, exercises: 0 });
    expect(await snapshot()).toEqual(before);
  });

  it('never changes what is already there (an edited label stays)', async () => {
    await seedContent(db, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: true });
    await db.update(clinicalListItem).set({ label: 'Uzman düzeltti' }).where(eq(clinicalListItem.itemKey, 'osteoporosis'));

    await seedContent(db, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: true });

    const [row] = await db.select().from(clinicalListItem).where(eq(clinicalListItem.itemKey, 'osteoporosis'));
    expect(row!.label).toBe('Uzman düzeltti');
  });

  it('fails clearly and writes nothing when the expert account is missing', async () => {
    await expect(seedContent(db, { expertEmail: 'nobody@example.com', now: NOW, includeTestExercises: true })).rejects.toThrow(/expert/i);

    const { items, rules, exercises, versions } = await snapshot();
    expect([items.length, rules.length, exercises.length, versions.length]).toEqual([0, 0, 0, 0]);
  });

  it('without the test-exercise flag it seeds lists and rules and skips every exercise', async () => {
    const result = await seedContent(db, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: false });

    const { items, rules, exercises, versions } = await snapshot();
    expect(result).toMatchObject({ exercises: 0, exercisesSkipped: true });
    expect(items.length).toBeGreaterThan(0);
    expect(rules.length).toBeGreaterThan(0);
    expect([exercises.length, versions.length]).toEqual([0, 0]);
  });

  it('rule identifiers are stable: one red_flag.<symptom> per flag and threshold.default', async () => {
    await seedContent(db, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: false });

    const { rules } = await snapshot();
    expect(rules.map((r) => r.ruleKey).sort()).toEqual(
      [...RED_FLAGS.map((f) => `red_flag.${f.key}`), 'threshold.default'].sort(),
    );
  });

  it('a failure half-way leaves nothing written (rollback)', async () => {
    // A database whose transaction fails when the first exercise is inserted: lists and rules were already written
    const failing = new Proxy(db, {
      get(target, prop, receiver) {
        if (prop !== 'transaction') return Reflect.get(target, prop, receiver) as unknown;
        return (run: (tx: typeof db) => Promise<unknown>) =>
          target.transaction((tx) =>
            run(
              new Proxy(tx, {
                get(txTarget, txProp, txReceiver) {
                  if (txProp !== 'insert') return Reflect.get(txTarget, txProp, txReceiver) as unknown;
                  return (table: unknown) => {
                    if (table === exercise) throw new Error('forced failure');
                    return txTarget.insert(table as typeof clinicalRule);
                  };
                },
              }) as unknown as typeof db,
            ),
          );
      },
    });

    await expect(
      seedContent(failing, { expertEmail: EXPERT_EMAIL, now: NOW, includeTestExercises: true }),
    ).rejects.toThrow('forced failure');

    const { items, rules, exercises, versions } = await snapshot();
    expect([items.length, rules.length, exercises.length, versions.length]).toEqual([0, 0, 0, 0]);
  });

  it('does not accept an account that is not an expert', async () => {
    await expect(seedContent(db, { expertEmail: 'admin@example.com', now: NOW, includeTestExercises: true })).rejects.toThrow(/expert/i);
    expect((await snapshot()).versions).toHaveLength(0);
  });
});
