import { and, desc, eq, inArray } from 'drizzle-orm';
import {
  readClinicalRules,
  readCurrentLibrary,
  readExerciseVersions,
  readListItems,
} from '../clinical-data/index.js';
import { AI_TIMEOUT_MS, AiError, buildAiRequest, requestSuggestions, type AiCandidate, type AiProvider } from '../ai/index.js';
import { db } from '../db/client.js';
import { exercisePlan, OPEN_PLAN_STATUSES, planExercise } from '../db/schema/plan.js';
import { healthSurvey } from '../db/schema/survey.js';
import { user } from '../db/schema/user.js';
import {
  assessRisk,
  buildCandidateList,
  filterSuggestions,
  normalizeKey,
  type ClinicalRule,
  type Exercise,
  type RiskReason as ClinicalRiskReason,
  type SurveyValues,
} from '../domain/clinical/index.js';
import { AppError } from '../errors/app-error.js';
import type { CreatePlanResponse, RiskReason } from './contract.js';
import { loadPlanDetail } from './detail.js';

export interface CreatePlanDeps {
  now: () => Date;
  ai: AiProvider;
  aiTimeoutMs?: number;
  /** Test seam: runs inside the save transaction after every row is written; a throw must leave nothing saved (K-5). */
  beforeCommit?: () => Promise<void>;
}

type SurveyRow = typeof healthSurvey.$inferSelect;

/** Only the values the rules and the AI read; the user id and row id stay out. */
function toSurveyValues(row: SurveyRow): SurveyValues {
  return {
    age: row.age,
    heightCm: row.heightCm,
    weightKg: row.weightKg,
    activityLevel: row.activityLevel,
    painRegions: row.painRegions,
    chronicConditions: row.chronicConditions,
    redFlags: row.redFlags,
    recentSurgery: row.recentSurgery,
    traumaHistory: row.traumaHistory,
  };
}

async function hasOpenPlan(userId: number): Promise<boolean> {
  const [open] = await db
    .select({ id: exercisePlan.id })
    .from(exercisePlan)
    .where(and(eq(exercisePlan.userId, userId), inArray(exercisePlan.status, [...OPEN_PLAN_STATUSES])))
    .limit(1);
  return open !== undefined;
}

/** `risky` reasons as the API shows them: a red flag with its list key and specialist label (K-4). */
async function toRiskReasons(reasons: readonly ClinicalRiskReason[], survey: SurveyValues): Promise<RiskReason[]> {
  let items;
  try {
    items = await readListItems(db, 'red_flag');
  } catch {
    throw new AppError('ERR_DB_CONNECTION');
  }
  return reasons.map((reason): RiskReason => {
    if (reason.type !== 'red_flag') return { kind: reason.type };
    const wanted = normalizeKey(reason.symptom);
    const key = survey.redFlags.find((selected) => normalizeKey(selected) === wanted) ?? reason.symptom;
    const item = items.find((entry) => normalizeKey(entry.key) === normalizeKey(key));
    return { kind: 'red_flag', key, label: item?.label ?? reason.symptom };
  });
}

/**
 * KAPSAM § 4.4 K-5: current survey -> K-4 -> K-7 -> AI (K-6) -> K-8 -> save in one transaction. Each step runs only if
 * the one before passed; on any failure nothing is saved. Health data is never logged (K-26): errors carry only codes.
 */
export async function createPlan(userId: number, deps: CreatePlanDeps): Promise<CreatePlanResponse> {
  // K-9: cheap check first; checked again inside the transaction
  if (await hasOpenPlan(userId)) throw new AppError('ERR_INVALID_STATE');

  // 1. current survey (the newest row)
  const [surveyRow] = await db
    .select()
    .from(healthSurvey)
    .where(eq(healthSurvey.userId, userId))
    .orderBy(desc(healthSurvey.createdAt), desc(healthSurvey.id))
    .limit(1);
  const survey = surveyRow ? toSurveyValues(surveyRow) : null;

  // 2. K-4 risk assessment, before any AI call
  let rules: ClinicalRule[] | null;
  try {
    rules = await readClinicalRules(db);
  } catch {
    rules = null; // "the risk rules cannot be read"
  }
  const risk = assessRisk(survey, rules);
  if (risk.kind === 'unassessable') {
    if (risk.reason === 'rule_not_found') throw new AppError('ERR_RULE_NOT_FOUND');
    throw new AppError('ERR_INVALID_INPUT'); // the survey is missing or invalid (no `fields`, docs/api/plan.md)
  }
  if (risk.kind === 'risky') {
    return { outcome: 'risky', reasons: await toRiskReasons(risk.reasons, survey!) };
  }
  if (!surveyRow || !survey) throw new AppError('ERR_INVALID_INPUT'); // unreachable: `eligible` needs a survey

  // 3. K-7 candidate list from the current library
  let library: Exercise[];
  let candidates: AiCandidate[];
  try {
    library = await readCurrentLibrary(db);
    const eligible = buildCandidateList(library, survey);
    const details = await readExerciseVersions(
      db,
      eligible.map((exercise) => ({ exerciseId: exercise.id, version: exercise.version })),
    );
    candidates = details.map((detail) => ({
      exerciseId: detail.id,
      measure: detail.measure,
      region: detail.region,
      difficulty: detail.difficulty,
      setsMin: detail.setsMin,
      setsMax: detail.setsMax,
      repsMin: detail.repsMin,
      repsMax: detail.repsMax,
      durationMin: detail.durationMin,
      durationMax: detail.durationMax,
    }));
  } catch {
    throw new AppError('ERR_DB_CONNECTION');
  }
  if (candidates.length === 0) throw new AppError('ERR_PLAN_NOT_CREATED');

  // 4. AI (K-6): only the allowed fields leave the server
  let answer;
  try {
    answer = await requestSuggestions(deps.ai, buildAiRequest(survey, candidates), deps.aiTimeoutMs ?? AI_TIMEOUT_MS);
  } catch (error) {
    throw new AppError(error instanceof AiError ? error.code : 'ERR_AI_UNAVAILABLE');
  }

  // 5. K-8 clinical filter
  const filtered = filterSuggestions({ suggestions: answer.suggestions, exercises: library, survey, rules });
  if (filtered.kind === 'failed') throw new AppError(filtered.code);
  const versionOf = new Map(library.map((exercise) => [exercise.id, exercise.version]));

  // 6. save, all or nothing
  const now = deps.now();
  const planId = await db.transaction(async (tx) => {
    // Lock the user row so two requests of one user cannot both pass the K-9 check
    await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for('update');
    const [open] = await tx
      .select({ id: exercisePlan.id })
      .from(exercisePlan)
      .where(and(eq(exercisePlan.userId, userId), inArray(exercisePlan.status, [...OPEN_PLAN_STATUSES])))
      .limit(1);
    if (open) throw new AppError('ERR_INVALID_STATE');

    const [created] = await tx
      .insert(exercisePlan)
      .values({
        userId,
        surveyId: surveyRow.id,
        status: 'pending_approval',
        ruleVersion: filtered.ruleVersion,
        promptVersion: answer.promptVersion,
        generator: 'ai',
        createdAt: now,
      })
      .$returningId();
    await tx.insert(planExercise).values(
      filtered.accepted.map((suggestion) => ({
        planId: created!.id,
        exerciseId: suggestion.exerciseId,
        exerciseVersion: versionOf.get(suggestion.exerciseId)!,
        week: suggestion.week,
        day: suggestion.day,
        sets: suggestion.sets,
        reps: suggestion.reps,
        durationSeconds: suggestion.durationSeconds,
      })),
    );
    await deps.beforeCommit?.();
    return created!.id;
  });

  const [plan] = await db.select().from(exercisePlan).where(eq(exercisePlan.id, planId)).limit(1);
  return { outcome: 'created', plan: await loadPlanDetail(plan!, now) };
}
