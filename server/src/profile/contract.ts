import { z } from 'zod';
import { calendarDay, idNumber, instant, painRegion, planStatus, scale010, percent } from '../plan/contract.js';
import { susStatus } from '../sus/contract.js';

// API contract of the profile area (İP-35a → page İP-35b, ST-1 and ST-3; ST-2 settings are browser-only). Doc:
// docs/api/profile.md. URL prefix: /api/profile. KAPSAM K-2, K-21, K-22, K-25, K-26, § 6. Users only: experts and
// admins get ERR_FORBIDDEN on every endpoint here (they cannot delete themselves, K-22).
// `examples` holds no request body with a password value (the secret guard blocks such text); the doc shows a
// placeholder instead.

const name = z.string().trim().min(1).max(50);
const listItem = z.object({ key: z.string(), label: z.string() });

/** One health survey as stored (K-3). Labels of conditions and red flags are specialist content, as stored. */
export const surveyAnswers = z.object({
  id: idNumber,
  createdAt: instant,
  /** Age when the survey was saved */
  age: z.number().int().min(18).max(100),
  heightCm: z.number().int().min(100).max(250),
  weightKg: z.number().min(30).max(300),
  activityLevel: z.enum(['low', 'medium', 'high']),
  painRegions: z.array(painRegion).min(1),
  /** "Hiçbiri" is an empty list */
  chronicConditions: z.array(listItem),
  redFlags: z.array(listItem),
  recentSurgery: z.boolean(),
  traumaHistory: z.boolean(),
});

// ---- GET /api/profile ------------------------------------------------------------------------------------------

export const getProfileQuery = z.object({});

export const getProfileResponse = z.object({
  user: z.object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
    birthDate: calendarDay,
    /** Age today, from the birth date */
    age: z.number().int().min(18).max(100),
    /** Sign-up time ("Üyelik") */
    createdAt: instant,
  }),
  /** The newest survey, null when none was saved yet */
  survey: surveyAnswers.nullable(),
  sus: susStatus,
});
export type GetProfileResponse = z.infer<typeof getProfileResponse>;

// ---- PATCH /api/profile ----------------------------------------------------------------------------------------

/** Only the name can change (ST-1b). Email and birth date are not accepted: any other key is dropped (K-2). */
export const updateProfileBody = z.object({ firstName: name, lastName: name });
export type UpdateProfileBody = z.infer<typeof updateProfileBody>;

export const updateProfileResponse = z.object({
  user: z.object({ firstName: z.string(), lastName: z.string() }),
});

// ---- GET /api/profile/data -------------------------------------------------------------------------------------

export const getMyDataQuery = z.object({});

/** Everything stored about the user (İG-09), shown on ST-3 in sections. No file download. No score of the SUS answer (K-21). */
export const getMyDataResponse = z.object({
  account: z.object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.string(),
    birthDate: calendarDay,
    createdAt: instant,
    kvkkConsentAt: instant,
    /** Time of the latest successful sign-in; null when none is recorded */
    lastSignInAt: instant.nullable(),
  }),
  /** Every survey, newest first */
  surveys: z.array(surveyAnswers),
  /** Every plan, newest first; `startDate` / `endDate` are null for a plan that was never approved */
  plans: z.array(
    z.object({
      id: idNumber,
      status: planStatus,
      startDate: calendarDay.nullable(),
      endDate: calendarDay.nullable(),
      doneCount: z.number().int().min(0),
      totalCount: z.number().int().min(0),
      percent,
      /** False for a plan that never started (rejected): no "Planı gör" link */
      viewable: z.boolean(),
    }),
  ),
  /** Marked exercises with their feedback, one entry per day, newest day first (the page folds the old days) */
  marks: z.array(
    z.object({
      date: calendarDay,
      items: z.array(
        z.object({
          planExerciseId: idNumber,
          exerciseName: z.string(),
          pain: scale010,
          difficulty: scale010,
          note: z.string().nullable(),
        }),
      ),
    }),
  ),
  /** The ten answers in item order (1-5); null while not answered. Never a score. */
  susAnswers: z.array(z.number().int().min(1).max(5)).length(10).nullable(),
  susAnsweredAt: instant.nullable(),
});
export type GetMyDataResponse = z.infer<typeof getMyDataResponse>;

// ---- POST /api/profile/delete ----------------------------------------------------------------------------------

/** The typed account password confirms the deletion (K-22). It is checked, never stored or logged. */
export const deleteAccountBody = z.object({ password: z.string().min(1) });
export type DeleteAccountBody = z.infer<typeof deleteAccountBody>;
// Answer: 204 No Content, no body; the session cookie is cleared.

// ---- Examples (design ekranlar.md § 28-30: Ayşe Yılmaz) -------------------------------------------------------

const survey = {
  id: 31,
  createdAt: '2027-03-22T07:02:00.000Z',
  age: 52,
  heightCm: 165,
  weightKg: 72,
  activityLevel: 'low',
  painRegions: ['lower_back', 'neck'],
  chronicConditions: [],
  redFlags: [],
  recentSurgery: false,
  traumaHistory: false,
};

const profileUser = {
  firstName: 'Ayşe',
  lastName: 'Yılmaz',
  email: 'ayse.yilmaz@ornek.com',
  birthDate: '1974-05-14',
  age: 52,
  createdAt: '2027-03-22T07:00:00.000Z',
};

export const examples = {
  getProfile: {
    user: profileUser,
    survey,
    sus: { status: 'offered', snoozedUntil: null, answeredAt: null },
  },
  getProfileNoSurvey: {
    user: profileUser,
    survey: null,
    sus: { status: 'not_offered', snoozedUntil: null, answeredAt: null },
  },
  updateProfileBody: { firstName: 'Ayşe', lastName: 'Yılmaz' },
  updateProfile: { user: { firstName: 'Ayşe', lastName: 'Yılmaz' } },
  getMyData: {
    account: {
      firstName: 'Ayşe',
      lastName: 'Yılmaz',
      email: 'ayse.yilmaz@ornek.com',
      birthDate: '1974-05-14',
      createdAt: '2027-03-22T07:00:00.000Z',
      kvkkConsentAt: '2027-03-22T07:02:00.000Z',
      lastSignInAt: '2027-04-07T06:28:00.000Z',
    },
    surveys: [{ ...survey, chronicConditions: [{ key: 'osteoporosis', label: 'Osteoporoz' }] }],
    plans: [{ id: 7, status: 'active', startDate: '2027-03-22', endDate: '2027-04-18', doneCount: 41, totalCount: 80, percent: 51, viewable: true },
      { id: 6, status: 'terminated', startDate: null, endDate: null, doneCount: 0, totalCount: 0, percent: 0, viewable: false },
    ],
    marks: [
      { date: '2027-04-07', items: [{ planExerciseId: 7048, exerciseName: 'Kedi-deve esnetmesi', pain: 2, difficulty: 3, note: null }] },
      {
        date: '2027-04-06',
        items: [
          { planExerciseId: 7045, exerciseName: 'Köprü kurma', pain: 3, difficulty: 4, note: 'Son setlerde belimde hafif çekilme oldu.' },
        ],
      },
    ],
    susAnswers: null,
    susAnsweredAt: null,
  },
};
