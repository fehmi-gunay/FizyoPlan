// Every `ERR_` code the API can answer with, composed from one list per area (errors/codes/<area>.ts). A package
// adds its codes to its own area file only, so packages never edit the same file. A code lives in exactly one list.
import { adminCodes } from './codes/admin.js';
import { baseCodes } from './codes/base.js';
import { exerciseDayCodes } from './codes/exercise-day.js';
import { panelExercisesCodes } from './codes/panel-exercises.js';
import { panelReviewCodes } from './codes/panel-review.js';
import { panelRulesCodes } from './codes/panel-rules.js';
import { passwordResetCodes } from './codes/password-reset.js';
import { planCodes } from './codes/plan.js';
import { profileCodes } from './codes/profile.js';
import { progressCodes } from './codes/progress.js';
import { reassessmentCodes } from './codes/reassessment.js';
import { statisticsCodes } from './codes/statistics.js';
import { surveyCodes } from './codes/survey.js';
import { susCodes } from './codes/sus.js';
import { todayCodes } from './codes/today.js';

/** The HTTP status each code is answered with unless an AppError says otherwise. */
export const DEFAULT_STATUS = {
  ...baseCodes,
  ...surveyCodes,
  ...planCodes,
  ...todayCodes,
  ...exerciseDayCodes,
  ...reassessmentCodes,
  ...progressCodes,
  ...passwordResetCodes,
  ...profileCodes,
  ...susCodes,
  ...panelExercisesCodes,
  ...panelRulesCodes,
  ...panelReviewCodes,
  ...adminCodes,
  ...statisticsCodes,
};

export type ErrorCode = keyof typeof DEFAULT_STATUS;

export const ERROR_CODES = Object.keys(DEFAULT_STATUS) as ErrorCode[];
