// Every Turkish text the user sees lives in `web/src/strings/` (CLAUDE.md "Decisions"), one file per area. This file
// only composes them, so `tr.<part>.<key>` keeps working. Texts are copied from design/ekranlar.md and
// design/tasarim-dili.md; a text that the design does not give is marked DECISION in a comment.
// A page package adds its texts and its ERR_ messages to its own area file and, for a new area, one line here.
import { adminErrors, adminStrings } from './admin.ts';
import { authErrors, authStrings } from './auth.ts';
import { commonStrings } from './common.ts';
import { commonErrors, unknownError } from './errors.ts';
import { exerciseDayErrors, exerciseDayStrings } from './exercise-day.ts';
import { fieldErrorStrings } from './fieldErrors.ts';
import { landingErrors, landingStrings } from './landing.ts';
import { panelExercisesErrors, panelExercisesStrings } from './panel-exercises.ts';
import { panelReviewErrors, panelReviewStrings } from './panel-review.ts';
import { panelRulesErrors, panelRulesStrings } from './panel-rules.ts';
import { panelCommonStrings } from './panelCommon.ts';
import { panelShellStrings } from './panelShell.ts';
import { resetErrors, resetStrings } from './password-reset.ts';
import { planErrors, planStrings } from './plan.ts';
import { profileErrors, profileStrings } from './profile.ts';
import { progressErrors, progressStrings } from './progress.ts';
import { reassessmentErrors, reassessmentStrings } from './reassessment.ts';
import { statisticsErrors, statisticsStrings } from './statistics.ts';
import { surveyErrors, surveyStrings } from './survey.ts';
import { susErrors, susStrings } from './sus.ts';
import { todayErrors, todayStrings } from './today.ts';
import { userShellStrings } from './userShell.ts';

export type { Message } from './message.ts';

export const tr = {
  ...commonStrings,
  ...userShellStrings,
  ...panelShellStrings,
  ...panelCommonStrings,
  ...authStrings,
  ...todayStrings,
  ...surveyStrings,
  ...planStrings,
  ...exerciseDayStrings,
  ...reassessmentStrings,
  ...progressStrings,
  ...resetStrings,
  ...profileStrings,
  ...susStrings,
  ...panelExercisesStrings,
  ...panelRulesStrings,
  ...panelReviewStrings,
  ...adminStrings,
  ...statisticsStrings,
  ...landingStrings,

  // Messages for every ERR_ code: the API sends codes, never text (CLAUDE.md "Decisions"). Each area owns the
  // messages of its codes; a code is in one file only.
  errors: {
    unknown: unknownError,
    byCode: {
      ...commonErrors,
      ...authErrors,
      ...todayErrors,
      ...surveyErrors,
      ...planErrors,
      ...exerciseDayErrors,
      ...reassessmentErrors,
      ...progressErrors,
      ...resetErrors,
      ...profileErrors,
      ...susErrors,
      ...panelExercisesErrors,
      ...panelRulesErrors,
      ...panelReviewErrors,
      ...adminErrors,
      ...statisticsErrors,
      ...landingErrors,
    },
  },

  fieldErrors: fieldErrorStrings,
} as const;

export type ErrorCode = keyof typeof tr.errors.byCode;
