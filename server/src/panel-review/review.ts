import { and, asc, desc, eq, inArray, sql, type SQL } from 'drizzle-orm';
import { readExerciseVersions, readListItems } from '../clinical-data/index.js';
import { db } from '../db/client.js';
import { exercise } from '../db/schema/exercise.js';
import { planReview } from '../db/schema/panel-review.js';
import { exercisePlan, planExercise } from '../db/schema/plan.js';
import { healthSurvey } from '../db/schema/survey.js';
import { user } from '../db/schema/user.js';
import { addDays, istanbulDate } from '../domain/clinical/index.js';
import { AppError } from '../errors/app-error.js';
import { countDonePerPlan, readFullMarks, readSuspension } from '../exercise-day/marks.js';
import type { DecisionBody, ListQuery, ListResponse, PlanResponse } from './contract.js';

type Progress = NonNullable<PlanResponse['progress']>;
type DecisionEntry = PlanResponse['decisions'][number];

/** "K-" + the user id padded to 4 digits (docs/api/panel-review.md "Open points"). The only handle of a user here. */
export function userCodeOf(userId: number): string {
  return `K-${String(userId).padStart(4, '0')}`;
}

/** The user id a search text names ("K-0042", "k42", "42"), or null when it is no user code. */
function userIdOfSearch(q: string): number | null {
  const match = /^(?:k-?)?0*(\d{1,9})$/i.exec(q.trim());
  return match ? Number(match[1]) : null;
}

// The newest decision of any expert for the plan of the outer query (K-19: the list shows the latest)
const latestDecisionSql = sql<string | null>`(select r.decision from PlanReview r where r.plan_id = ${exercisePlan.id} order by r.updated_at desc, r.id desc limit 1)`;

/** Plan items done / planned, locked items left out (K-17). */
function progressOf(done: number, total: number): Progress {
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** The number of unlocked plan items per plan id. */
async function plannedCounts(planIds: number[]): Promise<Map<number, number>> {
  if (planIds.length === 0) return new Map();
  const rows = await db
    .select({ planId: planExercise.planId, total: sql<number>`count(*)` })
    .from(planExercise)
    .innerJoin(exercise, eq(exercise.id, planExercise.exerciseId))
    .where(and(inArray(planExercise.planId, planIds), eq(exercise.approvalRemoved, false)))
    .groupBy(planExercise.planId);
  return new Map(rows.map((row) => [row.planId, Number(row.total)]));
}

export async function listPlans(query: ListQuery): Promise<ListResponse> {
  const conditions: SQL[] = [];
  if (query.q !== undefined && query.q !== '') {
    const userId = userIdOfSearch(query.q);
    // Not a user code: nothing matches
    conditions.push(userId === null ? sql`false` : eq(exercisePlan.userId, userId));
  }
  if (query.region) conditions.push(sql`json_contains(${healthSurvey.painRegions}, json_quote(${query.region}))`);
  if (query.status) conditions.push(eq(exercisePlan.status, query.status));
  if (query.review === 'unreviewed') conditions.push(sql`${latestDecisionSql} is null`);
  else if (query.review !== 'all') conditions.push(sql`${latestDecisionSql} = ${query.review}`);
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const direction = query.order === 'asc' ? asc : desc;
  const orderBy =
    query.sort === 'userCode'
      ? [direction(exercisePlan.userId), direction(exercisePlan.id)]
      : [direction(exercisePlan.createdAt), direction(exercisePlan.id)];

  const rows = await db
    .select({
      id: exercisePlan.id,
      userId: exercisePlan.userId,
      status: exercisePlan.status,
      createdAt: exercisePlan.createdAt,
      regions: healthSurvey.painRegions,
    })
    .from(exercisePlan)
    .innerJoin(healthSurvey, eq(healthSurvey.id, exercisePlan.surveyId))
    .where(where)
    .orderBy(...orderBy)
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);

  const [filtered] = await db
    .select({ total: sql<number>`count(*)` })
    .from(exercisePlan)
    .innerJoin(healthSurvey, eq(healthSurvey.id, exercisePlan.surveyId))
    .where(where);

  const [summary] = await db
    .select({
      total: sql<number>`count(*)`,
      unreviewed: sql<number>`coalesce(sum(${latestDecisionSql} is null), 0)`,
      notSuitable: sql<number>`coalesce(sum(${latestDecisionSql} = 'not_suitable'), 0)`,
    })
    .from(exercisePlan);

  const planIds = rows.map((row) => row.id);
  const counts = await plannedCounts(planIds);
  const doneCounts = await countDonePerPlan(planIds);
  const latest = await latestReviews(planIds);

  return {
    items: rows.map((row) => ({
      planId: row.id,
      userCode: userCodeOf(row.userId),
      regions: row.regions,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      progress: row.status === 'pending_approval' ? null : progressOf(doneCounts.get(row.id) ?? 0, counts.get(row.id) ?? 0),
      latestDecision: latest.get(row.id) ?? null,
    })),
    page: query.page,
    pageSize: query.pageSize,
    total: Number(filtered?.total ?? 0),
    summary: {
      total: Number(summary?.total ?? 0),
      unreviewed: Number(summary?.unreviewed ?? 0),
      notSuitable: Number(summary?.notSuitable ?? 0),
    },
  };
}

/** The newest decision of any expert per plan. */
async function latestReviews(planIds: number[]): Promise<Map<number, { decision: 'suitable' | 'not_suitable'; decidedAt: string }>> {
  const result = new Map<number, { decision: 'suitable' | 'not_suitable'; decidedAt: string }>();
  if (planIds.length === 0) return result;
  const rows = await db
    .select({ planId: planReview.planId, decision: planReview.decision, updatedAt: planReview.updatedAt })
    .from(planReview)
    .where(inArray(planReview.planId, planIds))
    .orderBy(desc(planReview.updatedAt), desc(planReview.id));
  // Newest first: the first row seen for a plan is its latest
  for (const row of rows) {
    if (!result.has(row.planId)) result.set(row.planId, { decision: row.decision, decidedAt: row.updatedAt.toISOString() });
  }
  return result;
}

/** Every expert's current decision on a plan, newest first; `mine` marks the caller's own (never for an admin). */
export async function readDecisions(planId: number, callerId: number | null): Promise<DecisionEntry[]> {
  const rows = await db
    .select({
      decision: planReview.decision,
      note: planReview.note,
      updatedAt: planReview.updatedAt,
      expertId: planReview.expertId,
      firstName: user.firstName,
      lastName: user.lastName,
    })
    .from(planReview)
    .innerJoin(user, eq(user.id, planReview.expertId))
    .where(eq(planReview.planId, planId))
    .orderBy(desc(planReview.updatedAt), desc(planReview.id));
  return rows.map((row) => ({
    decision: row.decision,
    note: row.note,
    decidedAt: row.updatedAt.toISOString(),
    // Experts' names are shown, never the plan owner's (K-19, K-24)
    expert: { displayName: `${row.firstName} ${row.lastName}`.trim() },
    mine: callerId !== null && row.expertId === callerId,
  }));
}

/** XP-2: the plan as the user got it, with the survey it was built from and every expert's decision. */
export async function readPlanForReview(planId: number, callerId: number | null): Promise<PlanResponse> {
  const [plan] = await db.select().from(exercisePlan).where(eq(exercisePlan.id, planId)).limit(1);
  if (!plan) throw new AppError('ERR_NOT_FOUND');
  // The survey the plan was built from (K-19), never the user's newest one
  const [survey] = await db.select().from(healthSurvey).where(eq(healthSurvey.id, plan.surveyId)).limit(1);
  if (!survey) throw new AppError('ERR_NOT_FOUND');

  const rows = await db.select().from(planExercise).where(eq(planExercise.planId, plan.id)).orderBy(asc(planExercise.id));
  const versions = await readExerciseVersions(
    db,
    rows.map((row) => ({ exerciseId: row.exerciseId, version: row.exerciseVersion })),
  );
  const byKey = new Map(versions.map((v) => [`${v.id}:${v.version}`, v]));

  const marks = await readFullMarks(plan.id);
  const chronic = await listLabels('chronic_condition', survey.chronicConditions);
  const flags = await listLabels('red_flag', survey.redFlags);

  const weeks = [1, 2, 3, 4].map((week) => ({
    week,
    days: [1, 2, 3, 4, 5, 6, 7].map((day) => ({
      day,
      // No dates until the plan has a start date (K-10)
      date: plan.startDate === null ? null : addDays(plan.startDate, (week - 1) * 7 + day - 1),
      items: rows
        .filter((row) => row.week === week && row.day === day)
        .map((row) => {
          const version = byKey.get(`${row.exerciseId}:${row.exerciseVersion}`);
          // A plan row always points at a stored version; a missing one is broken data
          if (!version) throw new AppError('ERR_INTERNAL');
          return {
            planExerciseId: row.id,
            exercise: { id: row.exerciseId, name: version.name, version: row.exerciseVersion },
            sets: row.sets,
            reps: row.reps,
            durationSeconds: row.durationSeconds,
            locked: version.locked,
            done: marks.has(row.id),
            markedAt: marks.get(row.id)?.recordedAt.toISOString() ?? null,
            pain: marks.get(row.id)?.pain ?? null,
            difficulty: marks.get(row.id)?.difficulty ?? null,
            note: marks.get(row.id)?.note ?? null,
          };
        }),
    })),
  }));
  const counted = weeks.flatMap((w) => w.days).flatMap((d) => d.items).filter((item) => !item.locked);
  const total = counted.length;
  const done = counted.filter((item) => item.done).length;
  const lastMarked = [...marks.values()].reduce<Date | null>((newest, mark) => (newest === null || mark.recordedAt > newest ? mark.recordedAt : newest), null);
  // Only a suspended plan shows what stopped it (K-13)
  const suspended = plan.status === 'suspended' ? await readSuspension(plan.id) : null;
  // DECISION: a suspension whose threshold rule could not be read has no thresholds to show — chose no suspension box
  // over inventing numbers because KAPSAM is silent; the plan status still says `suspended`.
  const suspension =
    suspended && suspended.thresholds
      ? {
          day: istanbulDate(suspended.recordedAt),
          exerciseName: suspended.exerciseName,
          pain: suspended.pain,
          difficulty: suspended.difficulty,
          painThreshold: suspended.thresholds.pain,
          difficultyThreshold: suspended.thresholds.difficulty,
        }
      : null;

  return {
    planId: plan.id,
    userCode: userCodeOf(plan.userId),
    status: plan.status,
    regions: survey.painRegions,
    createdAt: plan.createdAt.toISOString(),
    startDate: plan.startDate,
    endDate: plan.endDate,
    progress: plan.status === 'pending_approval' ? null : progressOf(done, total),
    lastMarkedAt: lastMarked?.toISOString() ?? null,
    // DECISION: the thresholds are the ones in force when the plan was suspended (stored with the progress record), not
    // `ExercisePlan.ruleVersion` (the rule version of the plan's filter) — chose them because they are what really suspended it.
    suspension,
    weeks,
    survey: {
      savedAt: survey.createdAt.toISOString(),
      age: survey.age,
      heightCm: survey.heightCm,
      weightKg: survey.weightKg,
      activityLevel: survey.activityLevel,
      painRegions: survey.painRegions,
      chronicConditions: chronic,
      redFlags: flags,
      recentSurgery: survey.recentSurgery,
      traumaHistory: survey.traumaHistory,
    },
    decisions: await readDecisions(plan.id, callerId),
  };
}

/** Keys of a specialist list with their labels; a key no longer in the list keeps the key as its label. */
async function listLabels(kind: 'chronic_condition' | 'red_flag', keys: string[]): Promise<{ key: string; label: string }[]> {
  if (keys.length === 0) return [];
  const items = await readListItems(db, kind);
  const labelOf = new Map(items.map((item) => [item.key, item.label]));
  return keys.map((key) => ({ key, label: labelOf.get(key) ?? key }));
}

/**
 * K-19: saves the expert's one decision for the plan, or replaces it. Only the PlanReview row is written: the plan row
 * is never touched, whatever its status.
 */
export async function saveDecision(planId: number, expertId: number, body: DecisionBody, now: Date): Promise<DecisionEntry[]> {
  const [plan] = await db.select({ id: exercisePlan.id }).from(exercisePlan).where(eq(exercisePlan.id, planId)).limit(1);
  if (!plan) throw new AppError('ERR_NOT_FOUND');
  const note = body.note === undefined || body.note === '' ? null : body.note;
  // The unique (plan, expert) pair makes a second save an update, also when two tabs save at once
  await db
    .insert(planReview)
    .values({ planId, expertId, decision: body.decision, note, createdAt: now, updatedAt: now })
    .onDuplicateKeyUpdate({ set: { decision: body.decision, note, updatedAt: now } });
  return readDecisions(planId, expertId);
}
