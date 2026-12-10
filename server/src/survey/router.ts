import { desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { ageOn, istanbulToday } from '../auth/age.js';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { readListItems } from '../clinical-data/index.js';
import { db } from '../db/client.js';
import { healthSurvey } from '../db/schema/survey.js';
import { user } from '../db/schema/user.js';
import { AppError, type FieldErrors } from '../errors/app-error.js';
import { validate } from '../middleware/validate.js';
import { surveyBody, type SurveyBody } from './schemas.js';

export interface SurveyRouterDeps {
  /** The current time; a parameter so time rules can be tested. */
  now: () => Date;
}

type SurveyRow = typeof healthSurvey.$inferSelect;

/** The survey as the API shows it: no user id, no age (the age is next to it, from the birth date). */
function toSurvey(row: SurveyRow) {
  return {
    id: row.id,
    createdAt: row.createdAt.toISOString(),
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

/** Field errors for list items that are not in the specialist list (`chronicConditions.0` style paths). */
function unknownItems(field: string, items: readonly string[], known: ReadonlySet<string>): FieldErrors {
  const fields: FieldErrors = {};
  items.forEach((item, index) => {
    if (!known.has(item)) fields[`${field}.${index}`] = 'invalid';
  });
  return fields;
}

async function readBirthDate(userId: number): Promise<string> {
  const [owner] = await db.select({ birthDate: user.birthDate }).from(user).where(eq(user.id, userId)).limit(1);
  if (!owner) throw new AppError('ERR_UNAUTHENTICATED');
  return owner.birthDate;
}

/**
 * Routes of the "survey" area, mounted at /api in routes.ts, so every route declares its full sub-path and its own
 * auth (a path-less `router.use` would answer every unknown /api route). Only the role `user` has a survey (K-2).
 * Request bodies are never logged: they are health data (K-26).
 */
export function createSurveyRouter(deps: SurveyRouterDeps): Router {
  const router = Router();

  router.get('/survey/options', requireAuth, requireRole('user'), async (_req, res) => {
    const [chronic, redFlags] = await Promise.all([readListItems(db, 'chronic_condition'), readListItems(db, 'red_flag')]);
    res.json({
      chronicConditions: chronic.map((item) => ({ key: item.key, label: item.label })),
      redFlags: redFlags.map((item) => ({ key: item.key, label: item.label })),
    });
  });

  router.get('/surveys/current', requireAuth, requireRole('user'), async (req, res) => {
    const userId = req.authUser!.id;
    const birthDate = await readBirthDate(userId);
    const [row] = await db
      .select()
      .from(healthSurvey)
      .where(eq(healthSurvey.userId, userId))
      .orderBy(desc(healthSurvey.createdAt), desc(healthSurvey.id))
      .limit(1);
    res.json({ age: ageOn(birthDate, istanbulToday(deps.now())), survey: row ? toSurvey(row) : null });
  });

  router.post('/surveys', requireAuth, requireRole('user'), validate({ body: surveyBody }), async (req, res) => {
    const userId = req.authUser!.id;
    const body = req.body as SurveyBody;

    const [chronic, redFlags] = await Promise.all([readListItems(db, 'chronic_condition'), readListItems(db, 'red_flag')]);
    const fields = {
      ...unknownItems('chronicConditions', body.chronicConditions, new Set(chronic.map((item) => item.key))),
      ...unknownItems('redFlags', body.redFlags, new Set(redFlags.map((item) => item.key))),
    };
    if (Object.keys(fields).length > 0) throw new AppError('ERR_INVALID_INPUT', { fields });

    const now = deps.now();
    const birthDate = await readBirthDate(userId);
    const [created] = await db
      .insert(healthSurvey)
      .values({
        userId,
        age: ageOn(birthDate, istanbulToday(now)),
        heightCm: body.heightCm,
        weightKg: body.weightKg,
        activityLevel: body.activityLevel,
        painRegions: body.painRegions,
        chronicConditions: body.chronicConditions,
        redFlags: body.redFlags,
        recentSurgery: body.recentSurgery,
        traumaHistory: body.traumaHistory,
        createdAt: now,
      })
      .$returningId();
    const [row] = await db.select().from(healthSurvey).where(eq(healthSurvey.id, created!.id)).limit(1);
    res.status(201).json({ survey: toSurvey(row!) });
  });

  return router;
}
