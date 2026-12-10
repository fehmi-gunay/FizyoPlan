import { and, count, desc, eq, inArray, max } from 'drizzle-orm';
import { ageOn, istanbulToday } from '../auth/age.js';
import { db } from '../db/client.js';
import { clinicalListItem } from '../db/schema/clinical-list-item.js';
import { exercise, exerciseVersion } from '../db/schema/exercise.js';
import { feedback, progressRecord } from '../db/schema/exercise-day.js';
import { loginLog } from '../db/schema/login-log.js';
import { passwordResetCode } from '../db/schema/password-reset.js';
import { exercisePlan, planExercise } from '../db/schema/plan.js';
import { healthSurvey } from '../db/schema/survey.js';
import { user } from '../db/schema/user.js';
import { istanbulDate } from '../domain/clinical/index.js';
import { AppError } from '../errors/app-error.js';
import { emailKeyOf } from '../password-reset/reset-code.js';
import { percentage } from '../reassessment/build.js';
import type { GetMyDataResponse, GetProfileResponse } from './contract.js';
import { deleteSusData, readSusAnswers, readSusStatus } from './sus-hook.js';

type SurveyRow = typeof healthSurvey.$inferSelect;

async function ownerOf(userId: number) {
  const [row] = await db.select().from(user).where(eq(user.id, userId)).limit(1);
  if (!row) throw new AppError('ERR_UNAUTHENTICATED');
  return row;
}

async function labelMaps() {
  const rows = await db
    .select({ kind: clinicalListItem.kind, key: clinicalListItem.itemKey, label: clinicalListItem.label })
    .from(clinicalListItem);
  const maps = { chronic_condition: new Map<string, string>(), red_flag: new Map<string, string>() };
  for (const row of rows) maps[row.kind].set(row.key, row.label);
  return maps;
}

function toSurvey(row: SurveyRow, labels: Awaited<ReturnType<typeof labelMaps>>) {
  // A key no longer in the list keeps the key as its label: nothing is dropped from "my data"
  const entry = (map: Map<string, string>) => (key: string) => ({ key, label: map.get(key) ?? key });
  return {
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    age: row.age,
    heightCm: row.heightCm,
    weightKg: row.weightKg,
    activityLevel: row.activityLevel,
    painRegions: row.painRegions,
    chronicConditions: row.chronicConditions.map(entry(labels.chronic_condition)),
    redFlags: row.redFlags.map(entry(labels.red_flag)),
    recentSurgery: row.recentSurgery,
    traumaHistory: row.traumaHistory,
  };
}

export async function getProfile(userId: number, now: Date): Promise<GetProfileResponse> {
  const owner = await ownerOf(userId);
  const [latest] = await db
    .select()
    .from(healthSurvey)
    .where(eq(healthSurvey.userId, userId))
    .orderBy(desc(healthSurvey.createdAt), desc(healthSurvey.id))
    .limit(1);
  return {
    user: {
      firstName: owner.firstName,
      lastName: owner.lastName,
      email: owner.email,
      birthDate: owner.birthDate,
      age: ageOn(owner.birthDate, istanbulToday(now)),
      createdAt: owner.createdAt.toISOString(),
    },
    survey: latest ? toSurvey(latest, await labelMaps()) : null,
    sus: await readSusStatus(userId, now),
  };
}

export async function updateName(userId: number, firstName: string, lastName: string, now: Date) {
  await db.update(user).set({ firstName, lastName, updatedAt: now }).where(eq(user.id, userId));
  return { user: { firstName, lastName } };
}

export async function getMyData(userId: number): Promise<GetMyDataResponse> {
  const owner = await ownerOf(userId);
  const labels = await labelMaps();

  const [lastIn] = await db
    .select({ at: max(loginLog.createdAt) })
    .from(loginLog)
    .where(and(eq(loginLog.userId, userId), eq(loginLog.event, 'sign_in'), eq(loginLog.result, 'success')));

  const surveys = await db
    .select()
    .from(healthSurvey)
    .where(eq(healthSurvey.userId, userId))
    .orderBy(desc(healthSurvey.createdAt), desc(healthSurvey.id));

  const plans = await db.select().from(exercisePlan).where(eq(exercisePlan.userId, userId)).orderBy(desc(exercisePlan.id));
  const planIds = plans.map((plan) => plan.id);

  const totals = new Map<number, number>();
  const dones = new Map<number, number>();
  let marks: GetMyDataResponse['marks'] = [];
  if (planIds.length > 0) {
    // K-17: an exercise whose approval was removed is left out of the counters
    const totalRows = await db
      .select({ planId: planExercise.planId, total: count() })
      .from(planExercise)
      .innerJoin(exercise, eq(exercise.id, planExercise.exerciseId))
      .where(and(inArray(planExercise.planId, planIds), eq(exercise.approvalRemoved, false)))
      .groupBy(planExercise.planId);
    for (const row of totalRows) totals.set(row.planId, Number(row.total));
    const doneRows = await db
      .select({ planId: progressRecord.planId, done: count() })
      .from(progressRecord)
      .innerJoin(planExercise, eq(planExercise.id, progressRecord.planExerciseId))
      .innerJoin(exercise, eq(exercise.id, planExercise.exerciseId))
      .where(and(inArray(progressRecord.planId, planIds), eq(progressRecord.done, true), eq(exercise.approvalRemoved, false)))
      .groupBy(progressRecord.planId);
    for (const row of doneRows) dones.set(row.planId, Number(row.done));

    const markRows = await db
      .select({
        planExerciseId: feedback.planExerciseId,
        recordedAt: feedback.recordedAt,
        pain: feedback.pain,
        difficulty: feedback.difficulty,
        note: feedback.note,
        name: exerciseVersion.name,
      })
      .from(feedback)
      .innerJoin(planExercise, eq(planExercise.id, feedback.planExerciseId))
      .leftJoin(
        exerciseVersion,
        and(eq(exerciseVersion.exerciseId, planExercise.exerciseId), eq(exerciseVersion.version, planExercise.exerciseVersion)),
      )
      .where(inArray(feedback.planId, planIds))
      .orderBy(desc(feedback.recordedAt), desc(feedback.id));
    const byDay = new Map<string, GetMyDataResponse['marks'][number]['items']>();
    for (const row of markRows) {
      const day = istanbulDate(row.recordedAt);
      const items = byDay.get(day) ?? [];
      items.push({ planExerciseId: row.planExerciseId, exerciseName: row.name ?? `#${row.planExerciseId}`, pain: row.pain, difficulty: row.difficulty, note: row.note });
      byDay.set(day, items);
    }
    marks = [...byDay.entries()].map(([date, items]) => ({ date, items }));
  }

  const sus = await readSusAnswers(userId);
  return {
    account: {
      firstName: owner.firstName,
      lastName: owner.lastName,
      email: owner.email,
      birthDate: owner.birthDate,
      createdAt: owner.createdAt.toISOString(),
      // DECISION: kvkkConsentAt is null for staff accounts only, which cannot reach this route; fall back to the sign-up time — chose createdAt over null because the contract says always set; KAPSAM silent
      kvkkConsentAt: (owner.kvkkConsentAt ?? owner.createdAt).toISOString(),
      lastSignInAt: lastIn?.at ? new Date(lastIn.at).toISOString() : null,
    },
    surveys: surveys.map((row) => toSurvey(row, labels)),
    plans: plans.map((plan) => {
      const doneCount = dones.get(plan.id) ?? 0;
      const totalCount = totals.get(plan.id) ?? 0;
      return {
        id: plan.id,
        status: plan.status,
        startDate: plan.startDate,
        endDate: plan.endDate,
        doneCount,
        totalCount,
        percent: percentage(doneCount, totalCount),
        // DECISION: a plan that was never approved (no start date) is not viewable, pending ones included — chose the narrower rule over also opening pending plans because the page links to read-only views of started plans only; KAPSAM silent
        viewable: plan.startDate !== null,
      };
    }),
    marks,
    susAnswers: sus ? sus.answers : null,
    susAnsweredAt: sus ? sus.answeredAt.toISOString() : null,
  };
}

/**
 * K-22: deletes the account and every row of the user in ONE transaction. Sign-in logs stay (K-25) as `deleted_user`;
 * the foreign key then sets their user id to NULL when the user row goes. Health surveys, plans (with their exercises,
 * progress records, feedback and expert reviews) go through the ON DELETE CASCADE keys of the user row.
 */
export async function deleteAccount(userId: number): Promise<void> {
  const owner = await ownerOf(userId);
  await db.transaction(async (tx) => {
    await tx.update(loginLog).set({ subject: 'deleted_user' }).where(eq(loginLog.userId, userId));
    await tx.delete(passwordResetCode).where(eq(passwordResetCode.emailKey, emailKeyOf(owner.email)));
    await deleteSusData(tx, userId);
    await tx.delete(user).where(eq(user.id, userId));
  });
}
