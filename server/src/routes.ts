import type { Express } from 'express';
import { createAdminRouter } from './admin/router.js';
import { createAuthRouter } from './auth/router.js';
import { createExerciseDayRouter } from './exercise-day/router.js';
import { mountRouter } from './middleware/mount-router.js';
import { createPanelExercisesRouter } from './panel-exercises/router.js';
import { createPanelReviewRouter } from './panel-review/router.js';
import { createPanelRulesRouter } from './panel-rules/router.js';
import { createPasswordResetRouter } from './password-reset/router.js';
import { createPlanRouter } from './plan/router.js';
import { createProfileRouter } from './profile/router.js';
import { createProgressRouter } from './progress/router.js';
import { createReassessmentRouter } from './reassessment/router.js';
import { createStatisticsRouter } from './statistics/router.js';
import { createSurveyRouter } from './survey/router.js';
import { createSusRouter } from './sus/router.js';
import { createTodayRouter } from './today/router.js';

// URL prefix of each area (one router per area in server/src/<area>/router.ts; a package adds its routes there and
// never edits this list). Prefixes do not overlap, except admin/statistics below admin (the longer one is mounted first).
//   auth             /api/auth
//   survey           /api            serves /api/survey/options, /api/surveys/current, /api/surveys (the router
//                                    declares the full sub-paths itself; it is mounted last so it never shadows another area)
//   plan             /api/plans
//   today            /api/today
//   exercise-day     /api/exercise-day
//   reassessment     /api/reassessment
//   progress         /api/progress
//   password-reset   /api/password-reset
//   profile          /api/profile
//   sus              /api/sus
//   panel-exercises  /api/panel/exercises
//   panel-rules      /api/panel/rules
//   panel-review     /api/panel/plans
//   admin            /api/admin
//   statistics       /api/admin/statistics

/** Mounts every feature router of the real server (tests mount the ones they need through `AppDeps.routes`). */
export function mountRoutes(app: Express): void {
  const deps = { now: () => new Date() };
  mountRouter(app, '/api/auth', createAuthRouter(deps));
  mountRouter(app, '/api/plans', createPlanRouter(deps));
  mountRouter(app, '/api/today', createTodayRouter(deps));
  mountRouter(app, '/api/exercise-day', createExerciseDayRouter(deps));
  mountRouter(app, '/api/reassessment', createReassessmentRouter(deps));
  mountRouter(app, '/api/progress', createProgressRouter(deps));
  mountRouter(app, '/api/password-reset', createPasswordResetRouter(deps));
  mountRouter(app, '/api/profile', createProfileRouter(deps));
  mountRouter(app, '/api/sus', createSusRouter(deps));
  mountRouter(app, '/api/panel/exercises', createPanelExercisesRouter(deps));
  mountRouter(app, '/api/panel/rules', createPanelRulesRouter(deps));
  mountRouter(app, '/api/panel/plans', createPanelReviewRouter(deps));
  mountRouter(app, '/api/admin/statistics', createStatisticsRouter(deps));
  mountRouter(app, '/api/admin', createAdminRouter(deps));
  mountRouter(app, '/api', createSurveyRouter(deps));
}
