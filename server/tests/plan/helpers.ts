import type { Express } from 'express';
import { SESSION_COOKIE, signSession } from '../../src/auth/session.js';
import type { AiProvider } from '../../src/ai/index.js';
import { clinicalListItem } from '../../src/db/schema/clinical-list-item.js';
import { clinicalRule } from '../../src/db/schema/clinical-rule.js';
import { exercise, exerciseVersion } from '../../src/db/schema/exercise.js';
import { exercisePlan, planExercise } from '../../src/db/schema/plan.js';
import { healthSurvey } from '../../src/db/schema/survey.js';
import { user } from '../../src/db/schema/user.js';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { createPlanRouter, type PlanRouterDeps } from '../../src/plan/router.js';
import { FIXED_NOW, resetAuthTables } from '../helpers/auth-app.js';
import { buildTestApp } from '../helpers/test-app.js';
import { clearTables, db } from '../helpers/test-db.js';

export { FIXED_NOW };

export function buildPlanApp(options: Partial<PlanRouterDeps> & { now?: () => Date } = {}) {
  const deps: PlanRouterDeps = { now: () => FIXED_NOW, ...options };
  return buildTestApp({ routes: (app: Express) => mountRouter(app, '/api/plans', createPlanRouter(deps)) });
}

export async function resetPlanTables(): Promise<void> {
  await clearTables(planExercise, exercisePlan, healthSurvey, exerciseVersion, exercise, clinicalRule, clinicalListItem);
  await resetAuthTables();
}

let counter = 0;
export async function signUp(role: 'user' | 'expert' | 'admin' = 'user') {
  counter += 1;
  const [created] = await db
    .insert(user)
    .values({
      firstName: 'Test',
      lastName: 'User',
      birthDate: '1990-05-20',
      email: `plan${counter}@example.com`,
      passwordHash: 'x',
      role,
      createdAt: FIXED_NOW,
      updatedAt: FIXED_NOW,
    })
    .$returningId();
  const id = created!.id;
  return { id, cookie: `${SESSION_COOKIE}=${signSession({ userId: id, sessionVersion: 0 })}` };
}

/** Clinical data of a small library: red-flag list and rule, threshold, chronic conditions. */
export async function seedClinicalData(ruleVersion = 1) {
  await db.insert(clinicalListItem).values([
    { kind: 'red_flag', itemKey: 'night_pain', label: 'Geceleri geçmeyen ağrı', sortOrder: 1, status: 'approved', createdAt: FIXED_NOW },
    { kind: 'chronic_condition', itemKey: 'diabetes', label: 'Diyabet', sortOrder: 1, status: 'approved', createdAt: FIXED_NOW },
  ]);
  await db.insert(clinicalRule).values([
    { ruleKey: 'red_flag.night_pain', type: 'red_flag', description: 'x', condition: { symptom: 'night_pain' }, constraint: {}, version: ruleVersion, status: 'approved', createdAt: FIXED_NOW },
    { ruleKey: 'threshold.default', type: 'threshold', description: 'x', condition: {}, constraint: { painThreshold: 7, difficultyThreshold: 9 }, version: 1, status: 'approved', createdAt: FIXED_NOW },
  ]);
}

export interface ExerciseSeed {
  region?: 'lower_back' | 'neck' | 'shoulder' | 'knee';
  approved?: boolean;
  contraindications?: string[];
  repsMax?: number;
  measure?: 'reps' | 'duration';
  name?: string;
  approvalRemoved?: boolean;
}

/** One exercise with one version (limits: sets 1-3, reps 5-repsMax for `reps`, duration 30-120 for `duration`); returns its id. */
export async function seedExercise(seed: ExerciseSeed = {}): Promise<number> {
  const [created] = await db
    .insert(exercise)
    .values({ createdAt: FIXED_NOW, approvalRemoved: seed.approvalRemoved ?? false })
    .$returningId();
  await insertVersion(created!.id, 1, seed);
  return created!.id;
}

export async function insertVersion(exerciseId: number, version: number, seed: ExerciseSeed = {}) {
  await db.insert(exerciseVersion).values({
    exerciseId,
    version,
    name: seed.name ?? `Egzersiz ${exerciseId}`,
    description: 'd',
    steps: 's',
    videoUrl: 'https://example.com/v.mp4',
    measure: seed.measure ?? 'reps',
    region: seed.region ?? 'lower_back',
    difficulty: 'easy',
    contraindications: seed.contraindications ?? [],
    setsMin: 1,
    setsMax: 3,
    // Only the range of the exercise's own measure is filled (K-8, KAPSAM § 6)
    repsMin: (seed.measure ?? 'reps') === 'reps' ? 5 : null,
    repsMax: (seed.measure ?? 'reps') === 'reps' ? (seed.repsMax ?? 15) : null,
    durationMin: seed.measure === 'duration' ? 30 : null,
    durationMax: seed.measure === 'duration' ? 120 : null,
    approved: seed.approved ?? true,
    createdAt: FIXED_NOW,
  });
}

export async function seedSurvey(userId: number, overrides: Partial<typeof healthSurvey.$inferInsert> = {}) {
  const [created] = await db
    .insert(healthSurvey)
    .values({
      userId,
      age: 35,
      heightCm: 175,
      weightKg: 70,
      activityLevel: 'medium',
      painRegions: ['lower_back'],
      chronicConditions: [],
      redFlags: [],
      recentSurgery: false,
      traumaHistory: false,
      createdAt: FIXED_NOW,
      ...overrides,
    })
    .$returningId();
  return created!.id;
}

/** An AI provider that records what it was asked and answers with `answer`. */
export function spyProvider(answer: (candidateIds: number[]) => unknown = defaultAnswer) {
  const calls: Parameters<AiProvider['suggest']>[1][] = [];
  const provider: AiProvider = {
    suggest(_prompt, request) {
      calls.push(request);
      return Promise.resolve(answer(request.candidates.map((c) => c.exerciseId)));
    },
  };
  return { provider, calls };
}

function defaultAnswer(ids: number[]) {
  return ids.map((exerciseId) => ({ exerciseId, week: 1, day: 1, sets: 2, reps: 10, durationSeconds: 60 }));
}
