import type { DataMarkDay, DataPlan, MyData, Profile, ProfileSurvey } from '../profile.ts';
import { registerMocks, type MockResponse } from './registry.ts';

// Mocks of the "profile" area (docs/api/profile.md). Reaching every state (the choice is kept in localStorage and
// read on each request, so reload the page after changing it):
//   localStorage.setItem('fizyoplan.mockProfile', '<scenario>')   (remove the key = normal)
//   normal   survey, SUS offered, plans, 13 marked days (ST-1a, ST-3a)
//   empty    no survey, SUS not offered, no plans, no marks (empty states)
//   susdone  SUS answered (ST-1 "cevapladınız", ST-3 ten answers)
//   slow     every answer after 4 s (loading skeletons, GE-1)
//   error    every answer 503 (error box with "Tekrar dene")
//   limit    deletion answers 429 (the warning box in the dialog)
// Deletion: the value "yanlis" is a wrong password (401 ERR_INVALID_CREDENTIALS, the dialog stays open); an empty
// value is 400 `required`; anything else deletes (204).
const SCENARIO_KEY = 'fizyoplan.mockProfile';

type Scenario = 'normal' | 'empty' | 'susdone' | 'slow' | 'error' | 'limit';

function scenario(): Scenario {
  const value = window.localStorage.getItem(SCENARIO_KEY);
  return value === 'empty' || value === 'susdone' || value === 'slow' || value === 'error' || value === 'limit'
    ? value
    : 'normal';
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// A scenario that changes every answer; null = go on with the normal answer
async function common(): Promise<MockResponse | null> {
  const current = scenario();
  if (current === 'slow') await wait(4000);
  if (current === 'error') return { status: 503, body: { code: 'ERR_DB_CONNECTION' } };
  return null;
}

const survey: ProfileSurvey = {
  id: 31,
  createdAt: '2027-03-22T07:02:00.000Z',
  age: 52,
  heightCm: 165,
  weightKg: 72,
  activityLevel: 'low',
  painRegions: ['lower_back', 'neck'],
  chronicConditions: [{ key: 'osteoporosis', label: 'Osteoporoz' }],
  redFlags: [],
  recentSurgery: false,
  traumaHistory: false,
};
const olderSurvey: ProfileSurvey = {
  ...survey,
  id: 12,
  createdAt: '2027-02-10T09:15:00.000Z',
  weightKg: 74.5,
  chronicConditions: [],
  redFlags: [{ key: 'night_pain', label: 'Geceleri geçmeyen ağrı' }],
  recentSurgery: true,
};

// The name changes with PATCH, so the next GET shows it (until a reload)
let firstName = 'Ayşe';
let lastName = 'Yılmaz';

function profile(): Profile {
  const current = scenario();
  const empty = current === 'empty';
  return {
    user: {
      firstName,
      lastName,
      email: 'ayse.yilmaz@ornek.com',
      birthDate: '1974-05-14',
      age: 52,
      createdAt: '2027-03-22T07:00:00.000Z',
    },
    survey: empty ? null : survey,
    sus: empty
      ? { status: 'not_offered', snoozedUntil: null, answeredAt: null }
      : current === 'susdone'
        ? { status: 'answered', snoozedUntil: null, answeredAt: '2027-04-07T06:30:00.000Z' }
        : { status: 'offered', snoozedUntil: null, answeredAt: null },
  };
}

const plans: DataPlan[] = [
  { id: 7, status: 'active', startDate: '2027-03-22', endDate: '2027-04-18', doneCount: 41, totalCount: 80, percent: 51, viewable: true },
  { id: 6, status: 'completed', startDate: '2027-02-10', endDate: '2027-03-09', doneCount: 70, totalCount: 80, percent: 88, viewable: true },
  { id: 5, status: 'terminated', startDate: null, endDate: null, doneCount: 0, totalCount: 0, percent: 0, viewable: false },
];

function markDays(): DataMarkDay[] {
  const days: DataMarkDay[] = [
    { date: '2027-04-07', items: [{ planExerciseId: 7048, exerciseName: 'Kedi-deve esnetmesi', pain: 2, difficulty: 3, note: null }] },
    {
      date: '2027-04-06',
      items: [
        { planExerciseId: 7046, exerciseName: 'Kedi-deve esnetmesi', pain: 2, difficulty: 3, note: null },
        { planExerciseId: 7045, exerciseName: 'Köprü kurma', pain: 3, difficulty: 4, note: 'Son setlerde belimde hafif çekilme oldu.' },
        { planExerciseId: 7044, exerciseName: 'Boyun yana esnetme', pain: 2, difficulty: 3, note: null },
      ],
    },
    {
      date: '2027-04-05',
      items: [
        { planExerciseId: 7040, exerciseName: 'Kedi-deve esnetmesi', pain: 2, difficulty: 3, note: null },
        { planExerciseId: 7041, exerciseName: 'Köprü kurma', pain: 3, difficulty: 4, note: null },
        { planExerciseId: 7042, exerciseName: 'Çene içe çekme', pain: 2, difficulty: 3, note: null },
        { planExerciseId: 7043, exerciseName: 'Boyun yana esnetme', pain: 2, difficulty: 4, note: null },
      ],
    },
  ];
  // Ten older days so that "Daha eski günleri göster (10 gün)" shows
  for (let i = 0; i < 10; i += 1) {
    const day = String(4 - i > 0 ? 4 - i : 28 - i).padStart(2, '0');
    const month = 4 - i > 0 ? '04' : '03';
    days.push({
      date: `2027-${month}-${day}`,
      items: [{ planExerciseId: 7000 - i, exerciseName: 'Kedi-deve esnetmesi', pain: 2, difficulty: 3, note: null }],
    });
  }
  return days;
}

function myData(): MyData {
  const current = scenario();
  const base = {
    account: {
      firstName,
      lastName,
      email: 'ayse.yilmaz@ornek.com',
      birthDate: '1974-05-14',
      createdAt: '2027-03-22T07:00:00.000Z',
      kvkkConsentAt: '2027-03-22T07:02:00.000Z',
      lastSignInAt: '2027-04-07T06:28:00.000Z',
    },
  };
  if (current === 'empty') {
    return { ...base, surveys: [], plans: [], marks: [], susAnswers: null, susAnsweredAt: null };
  }
  return {
    ...base,
    surveys: [survey, olderSurvey],
    plans,
    marks: markDays(),
    susAnswers: current === 'susdone' ? [4, 2, 4, 1, 5, 2, 4, 2, 4, 1] : null,
    susAnsweredAt: current === 'susdone' ? '2027-04-07T06:30:00.000Z' : null,
  };
}

registerMocks([
  {
    method: 'GET',
    path: '/profile',
    respond: async () => (await common()) ?? { status: 200, body: profile() },
  },
  {
    method: 'PATCH',
    path: '/profile',
    respond: async ({ body }) => {
      const failed = await common();
      if (failed) return failed;
      const input = body as { firstName?: string; lastName?: string };
      const first = (input.firstName ?? '').trim();
      const last = (input.lastName ?? '').trim();
      const fields: Record<string, 'required' | 'too_big'> = {};
      if (first === '') fields.firstName = 'required';
      else if (first.length > 50) fields.firstName = 'too_big';
      if (last === '') fields.lastName = 'required';
      else if (last.length > 50) fields.lastName = 'too_big';
      if (Object.keys(fields).length > 0) return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields } };
      firstName = first;
      lastName = last;
      return { status: 200, body: { user: { firstName, lastName } } };
    },
  },
  {
    method: 'GET',
    path: '/profile/data',
    respond: async () => (await common()) ?? { status: 200, body: myData() },
  },
  {
    method: 'POST',
    path: '/profile/delete',
    respond: async ({ body }) => {
      const failed = await common();
      if (failed) return failed;
      if (scenario() === 'limit') return { status: 429, body: { code: 'ERR_RATE_LIMITED' } };
      const typed = (body as { password?: string }).password ?? '';
      if (typed === '') return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields: { password: 'required' } } };
      if (typed === 'yanlis') return { status: 401, body: { code: 'ERR_INVALID_CREDENTIALS' } };
      return { status: 204 };
    },
    delayMs: 800,
  },
]);
