import { and, eq } from 'drizzle-orm';
import type { MySql2Database } from 'drizzle-orm/mysql2';
import {
  CHRONIC_CONDITIONS,
  EXERCISES,
  EXERCISE_DESCRIPTION,
  EXERCISE_STEPS,
  EXERCISE_VIDEO_BASE,
  RED_FLAGS,
  THRESHOLD_RULE,
  THRESHOLD_RULE_ID,
  redFlagRuleDescription,
  redFlagRuleId,
} from './seed-content-data.js';
import { clinicalListItem } from './schema/clinical-list-item.js';
import { clinicalRule } from './schema/clinical-rule.js';
import { exercise, exerciseVersion } from './schema/exercise.js';
import { user } from './schema/user.js';

export interface SeedContentResult {
  listItems: number;
  rules: number;
  exercises: number;
  /** True when the sample exercises were left out because they were not asked for. */
  exercisesSkipped: boolean;
}

/**
 * Adds the draft clinical content (KAPSAM § 7, K-18) in one transaction: the two specialist lists, one `red_flag`
 * rule per red flag, the θ rule and, only with `includeTestExercises` (a second explicit choice), the sample
 * exercises (test content, approved by the seeded expert so the candidate list is not empty). Only adds: whatever
 * already exists (matched by list item, rule identifier, exercise name) is left exactly as it is, so a second run
 * writes nothing. A missing expert account stops the run before anything is written, and a failure rolls everything
 * back.
 */
export async function seedContent(
  db: MySql2Database<Record<string, unknown>>,
  options: { expertEmail: string; now: Date; includeTestExercises: boolean },
): Promise<SeedContentResult> {
  const { now } = options;
  const email = options.expertEmail.trim().toLowerCase();

  return db.transaction(async (tx) => {
    const [expert] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.email, email), eq(user.role, 'expert')))
      .limit(1);
    if (!expert) {
      throw new Error('The content seed did not run: the expert account from SEED_EXPERT_EMAIL does not exist');
    }

    const result: SeedContentResult = {
      listItems: 0,
      rules: 0,
      exercises: 0,
      exercisesSkipped: !options.includeTestExercises,
    };

    // Lists
    const existingItems = await tx
      .select({ kind: clinicalListItem.kind, itemKey: clinicalListItem.itemKey })
      .from(clinicalListItem);
    const haveItem = new Set(existingItems.map((i) => `${i.kind}:${i.itemKey}`));
    for (const list of [CHRONIC_CONDITIONS, RED_FLAGS]) {
      for (const [index, item] of list.entries()) {
        if (haveItem.has(`${item.kind}:${item.key}`)) continue;
        await tx.insert(clinicalListItem).values({
          kind: item.kind,
          itemKey: item.key,
          label: item.label,
          sortOrder: index + 1,
          status: 'draft',
          createdAt: now,
        });
        result.listItems += 1;
      }
    }

    // Rules: a rule identifier that already exists (any version, any status) is skipped
    const existingRules = await tx.select({ ruleKey: clinicalRule.ruleKey }).from(clinicalRule);
    const haveRule = new Set(existingRules.map((r) => r.ruleKey));
    for (const flag of RED_FLAGS) {
      const ruleKey = redFlagRuleId(flag.key);
      if (haveRule.has(ruleKey)) continue;
      await tx.insert(clinicalRule).values({
        ruleKey,
        type: 'red_flag',
        description: redFlagRuleDescription(flag.label),
        condition: { symptom: flag.key },
        constraint: {},
        version: 1,
        status: 'draft',
        createdAt: now,
      });
      result.rules += 1;
    }
    if (!haveRule.has(THRESHOLD_RULE_ID)) {
      await tx.insert(clinicalRule).values({
        ruleKey: THRESHOLD_RULE_ID,
        type: 'threshold',
        description: THRESHOLD_RULE.description,
        condition: {},
        constraint: THRESHOLD_RULE.constraint,
        version: 1,
        status: 'draft',
        createdAt: now,
      });
      result.rules += 1;
    }

    // Exercises (each version 1); test content is marked on the identity row so every later version is covered
    if (options.includeTestExercises) {
      const existingNames = new Set(
        (await tx.select({ name: exerciseVersion.name }).from(exerciseVersion)).map((e) => e.name),
      );
      for (const sample of EXERCISES) {
        if (existingNames.has(sample.name)) continue;
        const [created] = await tx.insert(exercise).values({ isTestContent: true, createdAt: now }).$returningId();
        await tx.insert(exerciseVersion).values({
          exerciseId: created!.id,
          version: 1,
          name: sample.name,
          description: EXERCISE_DESCRIPTION,
          steps: EXERCISE_STEPS,
          videoUrl: `${EXERCISE_VIDEO_BASE}${sample.slug}.mp4`,
          region: sample.region,
          difficulty: sample.difficulty,
          contraindications: [...sample.contraindications],
          setsMin: sample.sets[0],
          setsMax: sample.sets[1],
          measure: sample.measure,
          repsMin: sample.measure === 'reps' ? sample.range[0] : null,
          repsMax: sample.measure === 'reps' ? sample.range[1] : null,
          durationMin: sample.measure === 'duration' ? sample.range[0] : null,
          durationMax: sample.measure === 'duration' ? sample.range[1] : null,
          approved: true,
          approvedBy: expert.id,
          approvedAt: now,
          createdBy: expert.id,
          createdAt: now,
        });
        result.exercises += 1;
      }
    }
    return result;
  });
}
