import type { CompleteBody, CompleteResponse, PlanExerciseDetail } from '../exercise-day.ts';
import { registerMocks, type MockResponse } from './registry.ts';

// Mocks of GET /api/exercise-day/:planExerciseId and POST .../complete (docs/api/exercise-day.md). Pick the state with
// `?mock=<name>` on the page address, e.g. `/egzersiz/7049?mock=locked`. Without `mock` the id decides (these are the
// ids of the TD-1 mocks): 7049 = reps today (EX-1a) · 7050 = timed today (EX-1b/c) · 7051 = done (EX-1d) ·
// 7046 = timed, yesterday (EX-1e) · 7048 = locked (EX-1h) · any other id = reps today.
//
// GET names: reps · timed · done · past · locked · video (a real https video plays: EX-1a "0:12 / 0:45" look; the other
// names point to a host that does not exist, so EX-1f "Video yüklenemedi." shows by itself; "Tekrar dene" fails
// again) · no_thresholds (K-13 rule unreadable: no warning box in EX-2) · loading (answers after 60 s, EX-1g) ·
// error (503) · offline (no connection) · forbidden (403) · invalid_state (409: plan not active / future day)
// · invalid_id (400)
// POST names (default `ok`; the thresholds of the answer are pain 7, difficulty 9 — a save at or above them suspends
// the plan, like the server): ok · suspend (always suspends) · last (this was the last open exercise, plan completed) ·
// save_error (503) · save_offline (no connection) · save_state (409: plan suspended meanwhile) · save_invalid (400
// with field errors) · save_slow (answers after 4 s, EX-2e "Kaydediliyor…")
// Query `kaynak=plan&hafta=3` on the page address is the "Planım" back link; the mock ignores it.

const DEAD_VIDEO = 'https://videos.fizyoplan.example/kopru-kurma.mp4';
// Dev only: a short public sample so the playing state can be seen
const SAMPLE_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

const BRIDGE_STEPS = [
  'Sırtüstü uzanın, dizlerinizi bükün, ayak tabanlarınızı kalça genişliğinde yere basın.',
  'Kollarınız yanlarda, avuçlarınız yere dönük dursun.',
  'Karnınızı hafifçe sıkın ve kalçanızı, omuzlarınızla dizleriniz düz bir çizgi olana kadar kaldırın.',
  '2 saniye bekleyin, sonra kalçanızı yavaşça indirin.',
  'Ağrınız artarsa durun.',
];
const CHIN_STEPS = [
  'Dik oturun, omuzlarınızı gevşek bırakın.',
  'Başınızı eğmeden çenenizi düz bir çizgide geriye doğru çekin.',
  'Bu konumda süre dolana kadar kalın, normal nefes alın.',
  'Yavaşça bırakın.',
];
const CAT_STEPS = [
  'Dört ayak üzerine gelin, eller omuz, dizler kalça hizasında olsun.',
  'Nefes verirken sırtınızı yavaşça yukarı yuvarlayın.',
  'Nefes alırken sırtınızı yavaşça çukurlaştırın.',
];

const THRESHOLDS = { pain: 7, difficulty: 9 };

function base(): PlanExerciseDetail {
  return {
    id: 7049,
    planId: 7,
    week: 3,
    weekDay: 3,
    date: '2027-04-07',
    isToday: true,
    planEndDate: '2027-04-18',
    mode: 'reps',
    sets: 3,
    reps: 12,
    durationSeconds: null,
    done: false,
    locked: false,
    canMark: true,
    feedback: null,
    thresholds: THRESHOLDS,
    exercise: {
      id: 12,
      name: 'Köprü kurma',
      region: 'lower_back',
      difficulty: 'medium',
      description: 'Kalça ve bel kaslarını güçlendiren köprü hareketi.',
      steps: BRIDGE_STEPS,
      videoUrl: DEAD_VIDEO,
    },
  };
}

const chin = (): PlanExerciseDetail => ({
  ...base(),
  id: 7050,
  mode: 'timed',
  sets: 2,
  reps: null,
  durationSeconds: 30,
  exercise: {
    id: 21,
    name: 'Çene içe çekme',
    region: 'neck',
    difficulty: 'easy',
    description: null,
    steps: CHIN_STEPS,
    videoUrl: DEAD_VIDEO,
  },
});

const states: Record<string, () => PlanExerciseDetail> = {
  reps: base,
  timed: chin,
  done: () => ({
    ...base(),
    id: 7051,
    sets: 2,
    reps: 10,
    durationSeconds: null,
    done: true,
    canMark: false,
    feedback: { pain: 2, difficulty: 3, note: null, recordedAt: '2027-04-07T05:30:00.000Z' },
    exercise: {
      id: 11,
      name: 'Kedi-deve esnetmesi',
      region: 'lower_back',
      difficulty: 'easy',
      description: null,
      steps: CAT_STEPS,
      videoUrl: DEAD_VIDEO,
    },
  }),
  past: () => ({ ...chin(), id: 7046, date: '2027-04-06', weekDay: 2, isToday: false }),
  locked: () => ({
    ...base(),
    id: 7048,
    mode: 'timed',
    sets: 2,
    reps: null,
    durationSeconds: 20,
    week: 4,
    weekDay: 2,
    date: '2027-04-13',
    canMark: false,
    locked: true,
    exercise: {
      id: 22,
      name: 'Boyun yana esnetme',
      region: 'neck',
      difficulty: 'easy',
      description: null,
      steps: null,
      videoUrl: null,
    },
  }),
  video: () => ({ ...base(), exercise: { ...base().exercise, videoUrl: SAMPLE_VIDEO } }),
  no_thresholds: () => ({ ...base(), thresholds: null }),
};

const byId: Record<string, string> = { '7049': 'reps', '7050': 'timed', '7051': 'done', '7046': 'past', '7048': 'locked' };

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function mockName(): string | null {
  return new URLSearchParams(window.location.search).get('mock');
}

async function respondGet(params: Record<string, string>): Promise<MockResponse> {
  const name = mockName() ?? byId[params.planExerciseId ?? ''] ?? 'reps';
  if (name === 'loading') await wait(60_000);
  if (name === 'error') return { status: 503, body: { code: 'ERR_DB_CONNECTION' } };
  if (name === 'offline') return { status: 400 };
  if (name === 'forbidden') return { status: 403, body: { code: 'ERR_FORBIDDEN' } };
  if (name === 'invalid_state') return { status: 409, body: { code: 'ERR_INVALID_STATE' } };
  if (name === 'invalid_id') return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields: { planExerciseId: 'invalid' } } };
  const detail = (states[name] ?? base)();
  // The id in the address wins, so the answer always matches the page (the TD-1 links use these ids)
  const id = Number(params.planExerciseId);
  return { status: 200, body: { planExercise: Number.isInteger(id) && id > 0 ? { ...detail, id } : detail } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function respondComplete(body: unknown, params: Record<string, string>): Promise<MockResponse> {
  const name = mockName() ?? 'ok';
  if (name === 'save_slow') await wait(4000);
  if (name === 'save_error') return { status: 503, body: { code: 'ERR_DB_CONNECTION' } };
  if (name === 'save_offline') return { status: 400 };
  if (name === 'save_state') return { status: 409, body: { code: 'ERR_INVALID_STATE' } };
  const input: Partial<CompleteBody> = isRecord(body) ? (body as Partial<CompleteBody>) : {};
  const { pain, difficulty } = input;
  if (name === 'save_invalid') {
    return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields: { pain: 'invalid', note: 'too_big' } } };
  }
  const inRange = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 10;
  if (!inRange(pain) || !inRange(difficulty)) {
    return {
      status: 400,
      body: {
        code: 'ERR_INVALID_INPUT',
        fields: {
          ...(inRange(pain) ? {} : { pain: 'required' }),
          ...(inRange(difficulty) ? {} : { difficulty: 'required' }),
        },
      },
    };
  }
  const note = typeof input.note === 'string' && input.note !== '' ? input.note : null;
  const reached: { measure: 'pain' | 'difficulty'; value: number; threshold: number }[] = [];
  if (pain >= THRESHOLDS.pain) reached.push({ measure: 'pain', value: pain, threshold: THRESHOLDS.pain });
  if (difficulty >= THRESHOLDS.difficulty) {
    reached.push({ measure: 'difficulty', value: difficulty, threshold: THRESHOLDS.difficulty });
  }
  const id = Number(params.planExerciseId);
  const recordedAt = '2027-04-07T06:45:00.000Z';
  const suspended = name === 'suspend' || reached.length > 0;
  const response: CompleteResponse = {
    feedback: { planExerciseId: id, pain, difficulty, note, recordedAt },
    plan: { id: 7, status: suspended ? 'suspended' : name === 'last' ? 'completed' : 'active' },
    suspension: suspended
      ? { suspendedAt: recordedAt, planExerciseId: id, exerciseName: 'Köprü kurma', reasons: reached }
      : null,
  };
  return { status: 201, body: response };
}

registerMocks([
  { method: 'GET', path: '/exercise-day/:planExerciseId', respond: ({ params }) => respondGet(params) },
  {
    method: 'POST',
    path: '/exercise-day/:planExerciseId/complete',
    respond: ({ body, params }) => respondComplete(body, params),
  },
]);
