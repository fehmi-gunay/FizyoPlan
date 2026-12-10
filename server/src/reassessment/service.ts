import { and, count, desc, eq, gt, inArray, ne } from 'drizzle-orm';
import { readClinicalRules, readExerciseVersions, readListItems } from '../clinical-data/index.js';
import { db } from '../db/client.js';
import { feedback, progressRecord } from '../db/schema/exercise-day.js';
import { exercise, exerciseVersion } from '../db/schema/exercise.js';
import { exercisePlan, OPEN_PLAN_STATUSES, planExercise } from '../db/schema/plan.js';
import { healthSurvey } from '../db/schema/survey.js';
import {
  assessRisk,
  checkCompletion,
  istanbulDate,
  normalizeKey,
  reassess,
  type ClinicalRule,
  type Feedback,
  type RiskReason as ClinicalRiskReason,
  type SurveyValues,
} from '../domain/clinical/index.js';
import { parseRedFlagRule } from '../domain/clinical/rule-data.js';
import { AppError } from '../errors/app-error.js';
import { countDonePerPlan, readPlanExercisesForCompletion, readSuspension } from '../exercise-day/marks.js';
import { loadPlanDetail } from '../plan/detail.js';
import type { RiskReason } from '../plan/contract.js';
import { buildChanges, percentage, toMyPlan } from './build.js';
import type {
  GetMyPlanResponse,
  GetReassessmentStatusResponse,
  StartReassessmentResponse,
} from './contract.js';

type PlanRow = typeof exercisePlan.$inferSelect;

const planRef = (plan: Pick<PlanRow, 'id' | 'status' | 'startDate' | 'endDate'>) => ({
  id: plan.id,
  status: plan.status,
  startDate: plan.startDate,
  endDate: plan.endDate,
});

/** Runs a read or a write; anything that is not an AppError becomes ERR_DB_CONNECTION, never the original message (K-26). */
async function guard<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('ERR_DB_CONNECTION');
  }
}

/**
 * K-15: an `active` plan becomes `completed` when every unlocked exercise is done or its end date has passed. There is
 * no scheduler (one server, no job runner): the check runs whenever a plan is opened (today page, marking, here).
 */
async function closeIfOver(plan: PlanRow, now: Date): Promise<PlanRow> {
  if (plan.status !== 'active' || !plan.endDate) return plan;
  const result = checkCompletion({
    status: 'active',
    planExercises: await readPlanExercisesForCompletion(plan.id),
    endDate: plan.endDate,
    now,
  });
  if (result.kind !== 'completed') return plan;
  await db
    .update(exercisePlan)
    .set({ status: 'completed' })
    .where(and(eq(exercisePlan.id, plan.id), eq(exercisePlan.status, 'active')));
  return { ...plan, status: 'completed' };
}

/** The user's open plan (K-9: at most one), after the K-15 check; null when it just completed or none is open. */
async function loadOpenPlan(userId: number, now: Date): Promise<PlanRow | null> {
  const [open] = await db
    .select()
    .from(exercisePlan)
    .where(and(eq(exercisePlan.userId, userId), inArray(exercisePlan.status, [...OPEN_PLAN_STATUSES])))
    .orderBy(desc(exercisePlan.id))
    .limit(1);
  if (!open) return null;
  const checked = await closeIfOver(open, now);
  return checked.status === 'completed' ? null : checked;
}

async function newestSurvey(userId: number) {
  const [row] = await db
    .select()
    .from(healthSurvey)
    .where(eq(healthSurvey.userId, userId))
    .orderBy(desc(healthSurvey.createdAt), desc(healthSurvey.id))
    .limit(1);
  return row;
}

// ---- PL-5 -----------------------------------------------------------------------------------------------------

export function getMyPlan(userId: number, now: Date): Promise<GetMyPlanResponse> {
  return guard(async () => {
    const today = istanbulDate(now);
    const open = await loadOpenPlan(userId, now);
    const [surveyRow] = await db.select({ id: healthSurvey.id }).from(healthSurvey).where(eq(healthSurvey.userId, userId)).limit(1);

    // Finished plans that were started (a rejected plan never ran), newest first
    const finished = (
      await db
        .select()
        .from(exercisePlan)
        .where(and(eq(exercisePlan.userId, userId), inArray(exercisePlan.status, ['completed', 'terminated'])))
        .orderBy(desc(exercisePlan.id))
    ).filter((plan) => plan.startDate !== null && plan.endDate !== null);
    const ids = finished.map((plan) => plan.id);
    const done = await countDonePerPlan(ids);
    const totals = new Map<number, number>();
    if (ids.length > 0) {
      const rows = await db
        .select({ planId: planExercise.planId, total: count() })
        .from(planExercise)
        .innerJoin(exercise, eq(exercise.id, planExercise.exerciseId))
        .where(and(inArray(planExercise.planId, ids), eq(exercise.approvalRemoved, false)))
        .groupBy(planExercise.planId);
      for (const row of rows) totals.set(row.planId, Number(row.total));
    }

    return {
      hasSurvey: surveyRow !== undefined,
      today,
      plan: open ? toMyPlan(await loadPlanDetail(open, now), today) : null,
      pastPlans: finished.map((plan) => {
        const doneCount = done.get(plan.id) ?? 0;
        const totalCount = totals.get(plan.id) ?? 0;
        return {
          id: plan.id,
          status: plan.status as 'completed' | 'terminated',
          startDate: plan.startDate!,
          endDate: plan.endDate!,
          doneCount,
          totalCount,
          percent: percentage(doneCount, totalCount),
        };
      }),
    };
  });
}

/** A finished plan of this user, read-only. Another user's plan and an unknown id answer the same (K-2). */
export function getPastPlan(userId: number, planId: number, now: Date) {
  return guard(async () => {
    const [found] = await db
      .select()
      .from(exercisePlan)
      .where(and(eq(exercisePlan.id, planId), eq(exercisePlan.userId, userId)))
      .limit(1);
    if (!found) throw new AppError('ERR_FORBIDDEN');
    const plan = await closeIfOver(found, now);
    if ((plan.status !== 'completed' && plan.status !== 'terminated') || plan.startDate === null) {
      throw new AppError('ERR_INVALID_STATE');
    }
    const view = toMyPlan(await loadPlanDetail(plan, now), null);
    return { plan: { ...view, status: plan.status } };
  });
}

// ---- PL-6 -----------------------------------------------------------------------------------------------------

export function getStatus(userId: number, now: Date): Promise<GetReassessmentStatusResponse> {
  return guard(async () => {
    const plan = await loadOpenPlan(userId, now);
    const none = { plan: null, suspension: null, surveyUpdatedAt: null, canReassess: false };
    if (!plan) return none;
    if (plan.status !== 'suspended' && plan.status !== 'under_review') {
      return { ...none, plan: planRef(plan) };
    }
    const record = await readSuspension(plan.id);
    let suspension;
    if (record) {
      suspension = {
        suspendedAt: record.recordedAt.toISOString(),
        planExerciseId: record.planExerciseId,
        exerciseName: record.exerciseName,
        reasons: record.reasons,
      };
    } else {
      // DECISION: a suspended plan with no suspending record (data written outside the API) — chose "now, the first
      // exercise of the plan, no reasons" (as GET /api/today does) over failing the page; KAPSAM silent. The survey
      // then counts as not updated, so "Yeniden değerlendir" stays off (the safe side).
      const [first] = await db.select({ id: planExercise.id, exerciseId: planExercise.exerciseId, version: planExercise.exerciseVersion })
        .from(planExercise).where(eq(planExercise.planId, plan.id)).orderBy(planExercise.id).limit(1);
      if (!first) throw new AppError('ERR_INTERNAL');
      const [version] = await readExerciseVersions(db, [{ exerciseId: first.exerciseId, version: first.version }]);
      suspension = { suspendedAt: now.toISOString(), planExerciseId: first.id, exerciseName: version?.name ?? '', reasons: [] };
    }
    const survey = await newestSurvey(userId);
    // K-14: only a survey saved after the suspension counts
    const updated = survey !== undefined && record !== null && survey.createdAt.getTime() > record.recordedAt.getTime();
    return {
      plan: planRef(plan),
      suspension,
      surveyUpdatedAt: updated ? survey.createdAt.toISOString() : null,
      canReassess: plan.status === 'suspended' && updated,
    };
  });
}

// ---- K-14 -----------------------------------------------------------------------------------------------------

export interface StartDeps {
  now: () => Date;
  /** Test seam: runs inside the transaction after every row is written; a throw must leave the plan `suspended`. */
  beforeCommit?: () => Promise<void>;
}

function toSurveyValues(row: typeof healthSurvey.$inferSelect): SurveyValues {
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

/** The red flags as the API shows them: list key and specialist label (K-4). */
async function toRiskReasons(reasons: readonly ClinicalRiskReason[], survey: SurveyValues): Promise<RiskReason[]> {
  const items = await readListItems(db, 'red_flag');
  return reasons.map((reason): RiskReason => {
    if (reason.type !== 'red_flag') return { kind: reason.type };
    const wanted = normalizeKey(reason.symptom);
    const key = survey.redFlags.find((selected) => normalizeKey(selected) === wanted) ?? reason.symptom;
    const item = items.find((entry) => normalizeKey(entry.key) === normalizeKey(key));
    return { kind: 'red_flag', key, label: item?.label ?? reason.symptom };
  });
}

/** True when the red-flag rules exist and every one can be read (so a selected flag without a rule is a data gap, not a read failure). */
function redFlagRulesReadable(rules: readonly ClinicalRule[]): boolean {
  const redFlagRules = rules.filter((rule) => rule.type === 'red_flag');
  return redFlagRules.length > 0 && redFlagRules.every((rule) => parseRedFlagRule(rule) !== null);
}

/**
 * K-14: `suspended` -> `under_review` -> result, in ONE transaction. On `failed` (or any error) the transaction rolls
 * back and the plan stays `suspended`. The user, plan and survey come from the session, never from the request (K-2).
 */
export function startReassessment(userId: number, deps: StartDeps): Promise<StartReassessmentResponse> {
  return guard(() => run(userId, deps));
}

async function run(userId: number, deps: StartDeps): Promise<StartReassessmentResponse> {
  const now = deps.now();
  const [open] = await db
    .select()
    .from(exercisePlan)
    .where(and(eq(exercisePlan.userId, userId), inArray(exercisePlan.status, [...OPEN_PLAN_STATUSES])))
    .orderBy(desc(exercisePlan.id))
    .limit(1);
  // K-14: only from `suspended`
  if (!open || open.status !== 'suspended') throw new AppError('ERR_INVALID_STATE');
  if (!open.endDate) throw new AppError('ERR_INTERNAL');

  const suspension = await readSuspension(open.id);
  // DECISION: a suspended plan with no suspending record cannot be reassessed — chose ERR_INVALID_STATE (nothing
  // changes) over guessing the suspending exercise; KAPSAM silent. The record is always written by the marking API.
  if (!suspension) throw new AppError('ERR_INVALID_STATE');

  // K-14: the survey must have been saved after the suspension
  const surveyRow = await newestSurvey(userId);
  if (!surveyRow || surveyRow.createdAt.getTime() <= suspension.recordedAt.getTime()) throw new AppError('ERR_INVALID_STATE');
  const survey = toSurveyValues(surveyRow);

  const rules = await readClinicalRules(db);
  const planExercises = await readPlanExercisesForCompletion(open.id);
  // K-16: every (exercise id, version) the plan uses
  const refs = [...new Map(planExercises.map((row) => [`${row.exerciseId}:${row.exerciseVersion}`, { exerciseId: row.exerciseId, version: row.exerciseVersion }])).values()];
  const library = await readExerciseVersions(db, refs);
  const measures = refs.length === 0 ? [] : await db
    .select({ exerciseId: exerciseVersion.exerciseId, version: exerciseVersion.version, measure: exerciseVersion.measure })
    .from(exerciseVersion)
    .where(inArray(exerciseVersion.exerciseId, refs.map((ref) => ref.exerciseId)));
  const measureOf = new Map(measures.map((m) => [`${m.exerciseId}:${m.version}`, m.measure]));
  const nameOf = new Map(library.map((v) => [`${v.id}:${v.version}`, v.name]));

  // DECISION: "the other latest feedback" (K-14 input) = feedback recorded after the previous suspension of this plan
  // (all feedback when there was none), because an earlier suspension was already handled by an earlier reassessment and
  // nothing is stored about it; K-14 / KAPSAM silent on how to find "since the plan was last active".
  const [previous] = await db
    .select({ recordedAt: progressRecord.recordedAt })
    .from(progressRecord)
    .where(and(eq(progressRecord.planId, open.id), eq(progressRecord.suspendedPlan, true), ne(progressRecord.planExerciseId, suspension.planExerciseId)))
    .orderBy(desc(progressRecord.recordedAt))
    .limit(1);
  const latestFeedback: Feedback[] = await db
    .select({ planExerciseId: feedback.planExerciseId, pain: feedback.pain, difficulty: feedback.difficulty })
    .from(feedback)
    .where(previous ? and(eq(feedback.planId, open.id), gt(feedback.recordedAt, previous.recordedAt)) : eq(feedback.planId, open.id));

  const result = reassess({
    planStatus: 'under_review',
    survey,
    rules,
    exercises: library,
    planExercises,
    suspendingFeedback: { planExerciseId: suspension.planExerciseId, pain: suspension.pain, difficulty: suspension.difficulty },
    latestFeedback,
  });
  // A selected red flag that no rule names ends the plan as unassessable (contract); K-14 reports it as a rule failure,
  // which is kept for rules that cannot be read at all.
  let unassessable = false;
  if (result.kind === 'failed' && result.reason === 'risk_rules_not_found') {
    const risk = assessRisk(survey, rules);
    unassessable = risk.kind === 'unassessable' && survey.redFlags.length > 0 && redFlagRulesReadable(rules);
  }

  return db.transaction(async (tx) => {
    // Lock the plan row: a second press or a panel action waits, then sees the new state
    const [plan] = await tx.select().from(exercisePlan).where(eq(exercisePlan.id, open.id)).for('update');
    if (!plan || plan.userId !== userId) throw new AppError('ERR_FORBIDDEN');
    if (plan.status !== 'suspended') throw new AppError('ERR_INVALID_STATE');
    await tx.update(exercisePlan).set({ status: 'under_review' }).where(eq(exercisePlan.id, plan.id));

    let status: 'active' | 'completed' | 'terminated';
    let outcome: StartReassessmentResponse['outcome'] = 'resumed';
    let changes: StartReassessmentResponse['changes'] = [];
    let reasons: RiskReason[] = [];
    const lookup = {
      nameOf: (exerciseId: number, version: number) => nameOf.get(`${exerciseId}:${version}`) ?? '',
      modeOf: (exerciseId: number, version: number) => (measureOf.get(`${exerciseId}:${version}`) === 'duration' ? ('timed' as const) : ('reps' as const)),
    };

    if (unassessable) {
      status = 'terminated';
      outcome = 'terminated_unassessable';
    } else if (result.kind === 'invalid_state' || result.kind === 'failed') {
      throw new AppError(result.code); // rolls back: the plan stays `suspended`
    } else if (result.kind === 'terminated' && result.reason !== 'no_exercise_left') {
      status = 'terminated';
      if (result.reason === 'risky') {
        outcome = 'terminated_risky';
        reasons = result.risk.kind === 'risky' ? await toRiskReasons(result.risk.reasons, survey) : [];
      } else {
        outcome = 'terminated_unassessable';
      }
    } else {
      const updated = result.kind === 'active' ? result.updated : [];
      const removedIds = result.kind === 'active' ? result.removedIds : planExercises.filter((r) => !r.done).map((r) => r.id);
      // `terminated` with no exercise left: K-14 does not list the removed ids, they are every row not done
      for (const row of updated) {
        await tx.update(planExercise).set({ sets: row.sets, reps: row.reps, durationSeconds: row.durationSeconds }).where(eq(planExercise.id, row.id));
      }
      if (removedIds.length > 0) {
        await tx.delete(planExercise).where(and(eq(planExercise.planId, plan.id), inArray(planExercise.id, removedIds)));
      }
      changes = buildChanges(planExercises, updated, removedIds, lookup);
      if (result.kind === 'terminated') {
        status = 'terminated';
        outcome = 'terminated_no_exercises';
      } else {
        status = 'active';
        // K-14 + K-15: when nothing is left to do (or the end date has passed) the plan completes right away
        const completion = checkCompletion({
          status: 'active',
          planExercises: await readPlanExercisesForCompletion(plan.id, tx),
          endDate: open.endDate!,
          now,
        });
        if (completion.kind === 'completed') status = 'completed';
      }
    }

    await tx.update(exercisePlan).set({ status }).where(eq(exercisePlan.id, plan.id));
    await deps.beforeCommit?.();
    return { outcome, plan: planRef({ ...plan, status }), changes, reasons };
  });
}
