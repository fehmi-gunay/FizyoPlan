import type {
  Exercise,
  ExerciseDifficulty,
  ExerciseInput,
  ExerciseListItem,
  ExerciseRegion,
  ListOption,
  Person,
} from '../panel-exercises.ts';
import { registerMocks, type MockRequest, type MockResponse } from './registry.ts';

// Mocks of the "panel-exercises" area (docs/api/panel-exercises.md). The sample data lives in this page load only
// (a reload starts over). The role comes from `?mockRole=expert|admin` (see mocks/auth.ts); approving needs `expert`.
//
// How to reach every state (sticky for the tab: `?mockState=<name>` on any address, `?mockState=none` clears it):
//   loading        `slow`: the list and the detail answer after 2.5 s
//   empty library  `empty` (XP-3d); the filters' "no result" state (XP-3c): search "zzz" or Bölge "Boyun" + search "kalça"
//   connection     `offline` (every answer breaks like a lost connection); server error: `server`
//   not found      /panel/egzersizler/999 (GE-2a)
//   conflict       `conflict`: the first save of an edit answers 409, as if "Kerem Aydın" saved a newer version just
//                  now; "Yine de kaydet" then saves
//   save error     `saveError`: every save answers 500 (the form keeps what was typed)
//   approve conflict  `approveConflict`: the first "Onayla" answers 409
// Sample exercises: 12 approved (Köprü kurma, 14 plans) · 31 awaiting approval (older approved version 3) ·
// 40 approval removed (locked in 7 plans) · 41 never approved · /12?version=1 an older version.

const STATE_KEY = 'fizyoplan.mockState.panelExercises';

function mockState(): string {
  const fromQuery = new URLSearchParams(window.location.search).get('mockState');
  if (fromQuery === 'none') window.sessionStorage.removeItem(STATE_KEY);
  else if (fromQuery) window.sessionStorage.setItem(STATE_KEY, fromQuery);
  return window.sessionStorage.getItem(STATE_KEY) ?? 'none';
}

function isExpert(): boolean {
  return window.localStorage.getItem('fizyoplan.mockRole') === 'expert';
}

const error = (status: number, code: string, fields?: Record<string, string>): MockResponse => ({
  status,
  body: { code, ...(fields ? { fields } : {}) },
});

// Answers of the states that break every request
function brokenState(): MockResponse | null {
  const state = mockState();
  if (state === 'offline') return { status: 400, body: 'not json' };
  if (state === 'server') return error(500, 'ERR_INTERNAL');
  return null;
}

const KERA: Person = { displayName: 'Dr. Fzt. Elif Kara' };
const KEREM: Person = { displayName: 'Kerem Aydın' };

const contraindicationOptions: ListOption[] = [
  { key: 'lumbar_disc_herniation', label: 'Bel fıtığı' },
  { key: 'cervical_disc_herniation', label: 'Boyun fıtığı' },
  { key: 'osteoporosis', label: 'Kemik erimesi (osteoporoz)' },
  { key: 'rheumatoid_arthritis', label: 'Romatoid artrit' },
];

function labelsOf(keys: string[]): ListOption[] {
  return contraindicationOptions.filter((option) => keys.includes(option.key));
}

const STEPS = 'Başlangıç pozisyonunu alın.\nHareketi yavaşça yapın.\nBaşlangıç pozisyonuna dönün.';

function sample(
  id: number,
  name: string,
  region: ExerciseRegion,
  difficulty: ExerciseDifficulty,
  extra: Partial<Exercise> = {},
): Exercise {
  return {
    id,
    version: 1,
    currentVersion: 1,
    name,
    region,
    difficulty,
    description: `${name} egzersizi, ilgili bölgenin hareket açıklığını ve gücünü artırır.`,
    steps: STEPS,
    videoUrl: 'https://video.fizyoplan.example/ornek.mp4',
    measure: 'reps',
    sets: { min: 2, max: 3 },
    reps: { min: 8, max: 12 },
    duration: null,
    contraindications: [],
    approval: { approved: true, approvalRemoved: false, approvedBy: KERA, approvedAt: '2027-02-26T08:15:00.000Z' },
    lastApproved: null,
    savedBy: KERA,
    savedAt: '2027-02-25T13:40:00.000Z',
    activePlans: [],
    ...extra,
  };
}

const pendingApproval = { approved: false, approvalRemoved: false, approvedBy: null, approvedAt: null };

function initialStore(): Exercise[] {
  const list: Exercise[] = [
    sample(12, 'Köprü kurma', 'lower_back', 'medium', {
      version: 2,
      currentVersion: 2,
      description: 'Sırtüstü yatarak kalçayı yukarı kaldırıp indirerek bel ve kalça kaslarını güçlendirir.',
      steps:
        'Sırtüstü yatın, dizlerinizi bükün.\nAyaklarınız kalça genişliğinde yerde olsun.\nKalçanızı omuzlarınızla aynı hizaya gelene kadar kaldırın.\nBir saniye bekleyip yavaşça indirin.',
      videoUrl: 'https://video.fizyoplan.example/kopru-kurma.mp4',
      reps: { min: 8, max: 15 },
      contraindications: labelsOf(['lumbar_disc_herniation']),
      activePlans: [{ version: 2, count: 14 }],
      savedAt: '2027-02-25T13:40:00.000Z',
    }),
    sample(31, 'Duvarda omuz kaydırma', 'shoulder', 'easy', {
      version: 4,
      currentVersion: 4,
      description: 'Elleri duvarda yukarı kaydırarak omuz hareket açıklığını artırır.',
      steps:
        'Duvara dönük durun.\nAvuçlarınızı omuz hizasında duvara koyun.\nEllerinizi yavaşça yukarı kaydırın.\nAğrı olmayan yerde durup geri inin.',
      videoUrl: 'https://video.fizyoplan.example/duvarda-omuz-kaydirma.mp4',
      measure: 'duration',
      reps: null,
      duration: { min: 30, max: 120 },
      approval: pendingApproval,
      lastApproved: { version: 3, approvedBy: KERA, approvedAt: '2027-03-02T09:00:00.000Z' },
      savedBy: KEREM,
      savedAt: '2027-04-06T11:20:00.000Z',
      activePlans: [{ version: 3, count: 5 }],
    }),
    sample(40, 'Yan yatış bacak kaldırma', 'lower_back', 'medium', {
      approval: { approved: false, approvalRemoved: true, approvedBy: KERA, approvedAt: '2027-03-10T10:00:00.000Z' },
      lastApproved: { version: 1, approvedBy: KERA, approvedAt: '2027-03-10T10:00:00.000Z' },
      activePlans: [{ version: 1, count: 7 }],
      savedAt: '2027-03-09T09:00:00.000Z',
    }),
    sample(41, 'Boyun izometrik güçlendirme', 'neck', 'easy', {
      approval: pendingApproval,
      savedBy: KEREM,
      savedAt: '2027-04-05T08:30:00.000Z',
    }),
    sample(42, 'Kapı aralığında göğüs esnetme', 'shoulder', 'easy', {
      measure: 'duration',
      reps: null,
      duration: { min: 20, max: 40 },
      approval: pendingApproval,
      savedBy: KEREM,
      savedAt: '2027-04-04T14:10:00.000Z',
    }),
  ];
  const regions: ExerciseRegion[] = ['lower_back', 'neck', 'shoulder', 'knee'];
  const difficulties: ExerciseDifficulty[] = ['easy', 'medium', 'hard'];
  const names = [
    'Kedi deve hareketi', 'Çocuk pozu', 'Dizli şınav', 'Yan plank', 'Kuş köpek', 'Duvar squat', 'Düz bacak kaldırma',
    'Topuk kaydırma', 'Havlu ile boyun esnetme', 'Omuz silkme', 'Pendulum hareketi', 'Bant ile dış rotasyon', 'Step up',
    'Hamstring esnetme', 'Kalça köprüsü tek bacak', 'Boyun yan esnetme', 'Skapula sıkıştırma', 'Mini squat',
    'Dizi uzatma oturarak', 'Piriformis esnetme', 'Duvar şınavı', 'Bant ile kürek çekme', 'Ayak bileği pompası',
    'Boyun rotasyonu', 'Diz bükme yatarak',
  ];
  names.forEach((name, index) => {
    list.push(
      sample(100 + index, name, regions[index % 4], difficulties[index % 3], {
        savedAt: `2027-0${1 + (index % 3)}-${String(10 + (index % 18)).padStart(2, '0')}T10:00:00.000Z`,
        activePlans: index % 5 === 0 ? [{ version: 1, count: 2 + index }] : [],
      }),
    );
  });
  return list;
}

let store: Exercise[] = initialStore();
// Older versions that can be read with ?version=N (version 1 of Köprü kurma)
const olderVersions: Record<string, Exercise> = {
  '12:1': {
    ...store[0],
    version: 1,
    reps: { min: 6, max: 10 },
    steps: 'Sırtüstü yatın, dizlerinizi bükün.\nKalçanızı kaldırın.\nİndirin.',
    approval: { approved: false, approvalRemoved: false, approvedBy: KERA, approvedAt: '2027-02-01T09:00:00.000Z' },
    lastApproved: { version: 2, approvedBy: KERA, approvedAt: '2027-02-26T08:15:00.000Z' },
    savedAt: '2027-01-30T09:00:00.000Z',
  },
};

let conflictServed = false;
let approveConflictServed = false;

function find(id: string): Exercise | undefined {
  return store.find((exercise) => String(exercise.id) === id);
}

function toListItem(exercise: Exercise): ExerciseListItem {
  return {
    id: exercise.id,
    name: exercise.name,
    region: exercise.region,
    difficulty: exercise.difficulty,
    approved: exercise.approval.approved,
    version: exercise.version,
    updatedAt: exercise.savedAt,
  };
}

function summary() {
  const source = mockState() === 'empty' ? [] : store;
  return { total: source.length, pending: source.filter((exercise) => !exercise.approval.approved).length };
}

function replace(next: Exercise): void {
  store = store.map((exercise) => (exercise.id === next.id ? next : exercise));
}

// `slow` makes the list and the detail answer late, so the loading skeletons can be seen
function slowIfAsked(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, mockState() === 'slow' ? 2500 : 0));
}

async function list({ query }: MockRequest): Promise<MockResponse> {
  await slowIfAsked();
  const broken = brokenState();
  if (broken) return broken;
  const source = mockState() === 'empty' ? [] : store;
  const q = (query.get('q') ?? '').trim().toLocaleLowerCase('tr');
  const region = query.get('region');
  const difficulty = query.get('difficulty');
  const approval = query.get('approval') ?? 'all';
  let items = source.map(toListItem).filter((item) => {
    if (q && !item.name.toLocaleLowerCase('tr').includes(q)) return false;
    if (region && item.region !== region) return false;
    if (difficulty && item.difficulty !== difficulty) return false;
    if (approval === 'pending' && item.approved) return false;
    if (approval === 'approved' && !item.approved) return false;
    return true;
  });
  const sort = query.get('sort') ?? 'name';
  const direction = query.get('order') === 'desc' ? -1 : 1;
  items = [...items].sort((a, b) =>
    sort === 'updatedAt' ? a.updatedAt.localeCompare(b.updatedAt) * direction : a.name.localeCompare(b.name, 'tr') * direction,
  );
  const pageSize = Math.min(50, Math.max(1, Number(query.get('pageSize') ?? 20)));
  const page = Math.max(1, Number(query.get('page') ?? 1));
  return {
    status: 200,
    body: { items: items.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: items.length, summary: summary() },
  };
}

function conflictBody(exercise: Exercise): MockResponse {
  return {
    status: 409,
    body: {
      code: 'ERR_VERSION_CONFLICT',
      conflict: { currentVersion: exercise.currentVersion, savedBy: exercise.savedBy, savedAt: exercise.savedAt },
    },
  };
}

function save(exercise: Exercise | null, input: ExerciseInput & { baseVersion?: number }): Exercise {
  const fields: ExerciseInput = {
    name: input.name,
    region: input.region,
    difficulty: input.difficulty,
    description: input.description,
    steps: input.steps,
    videoUrl: input.videoUrl,
    measure: input.measure,
    sets: input.sets,
    reps: input.reps,
    duration: input.duration,
    contraindications: input.contraindications,
  };
  const version = exercise ? exercise.currentVersion + 1 : 1;
  const next: Exercise = {
    ...(exercise ?? sample(Math.max(...store.map((item) => item.id)) + 1, fields.name, fields.region, fields.difficulty)),
    ...fields,
    contraindications: labelsOf(fields.contraindications),
    version,
    currentVersion: version,
    approval: { approved: false, approvalRemoved: exercise?.approval.approvalRemoved ?? false, approvedBy: null, approvedAt: null },
    lastApproved: exercise ? (exercise.lastApproved ?? (exercise.approval.approved ? { version: exercise.version, approvedBy: exercise.approval.approvedBy, approvedAt: exercise.approval.approvedAt } : null)) : null,
    savedBy: KERA,
    savedAt: new Date().toISOString(),
  };
  if (exercise) replace(next);
  else store = [...store, next];
  return next;
}

registerMocks([
  { method: 'GET', path: '/panel/exercises', respond: list, delayMs: 150 },
  {
    method: 'GET',
    path: '/panel/exercises/options',
    respond: () => brokenState() ?? { status: 200, body: { contraindications: contraindicationOptions } },
  },
  {
    method: 'GET',
    path: '/panel/exercises/:id',
    respond: async ({ params, query }) => {
      await slowIfAsked();
      const broken = brokenState();
      if (broken) return broken;
      const exercise = find(params.id);
      if (!exercise) return error(404, 'ERR_NOT_FOUND');
      const version = query.get('version');
      if (version && Number(version) !== exercise.currentVersion) {
        const older = olderVersions[`${exercise.id}:${version}`];
        return older ? { status: 200, body: older } : error(404, 'ERR_NOT_FOUND');
      }
      return { status: 200, body: exercise };
    },
    delayMs: 400,
  },
  {
    method: 'POST',
    path: '/panel/exercises',
    respond: ({ body }) => {
      const broken = brokenState();
      if (broken) return broken;
      if (mockState() === 'saveError') return error(500, 'ERR_INTERNAL');
      return { status: 201, body: save(null, body as ExerciseInput) };
    },
    delayMs: 600,
  },
  {
    method: 'PUT',
    path: '/panel/exercises/:id',
    respond: ({ params, body }) => {
      const broken = brokenState();
      if (broken) return broken;
      const exercise = find(params.id);
      if (!exercise) return error(404, 'ERR_NOT_FOUND');
      if (mockState() === 'saveError') return error(500, 'ERR_INTERNAL');
      const input = body as ExerciseInput & { baseVersion: number };
      if (mockState() === 'conflict' && !conflictServed) {
        // Someone else saved the next version while this form was open
        conflictServed = true;
        const other = save(exercise, { ...exercise, contraindications: exercise.contraindications.map((c) => c.key) });
        replace({ ...other, savedBy: KEREM });
        return conflictBody({ ...other, savedBy: KEREM });
      }
      if (input.baseVersion !== exercise.currentVersion) return conflictBody(exercise);
      return { status: 200, body: save(exercise, input) };
    },
    delayMs: 600,
  },
  {
    method: 'POST',
    path: '/panel/exercises/:id/approve',
    respond: ({ params, body }) => {
      const broken = brokenState();
      if (broken) return broken;
      if (!isExpert()) return error(403, 'ERR_FORBIDDEN');
      const exercise = find(params.id);
      if (!exercise) return error(404, 'ERR_NOT_FOUND');
      if (mockState() === 'approveConflict' && !approveConflictServed) {
        approveConflictServed = true;
        const other = save(exercise, { ...exercise, contraindications: exercise.contraindications.map((c) => c.key) });
        replace({ ...other, savedBy: KEREM });
        return conflictBody({ ...other, savedBy: KEREM });
      }
      if ((body as { baseVersion: number }).baseVersion !== exercise.currentVersion) return conflictBody(exercise);
      if (exercise.approval.approved) return error(409, 'ERR_INVALID_STATE');
      const next: Exercise = {
        ...exercise,
        approval: { approved: true, approvalRemoved: false, approvedBy: KERA, approvedAt: new Date().toISOString() },
        lastApproved: null,
      };
      replace(next);
      return { status: 200, body: next };
    },
    delayMs: 500,
  },
  {
    method: 'POST',
    path: '/panel/exercises/:id/remove-approval',
    respond: ({ params }) => {
      const broken = brokenState();
      if (broken) return broken;
      if (!isExpert()) return error(403, 'ERR_FORBIDDEN');
      const exercise = find(params.id);
      if (!exercise) return error(404, 'ERR_NOT_FOUND');
      if (exercise.approval.approvalRemoved || (!exercise.approval.approved && !exercise.lastApproved)) {
        return error(409, 'ERR_INVALID_STATE');
      }
      const next: Exercise = { ...exercise, approval: { ...exercise.approval, approved: false, approvalRemoved: true } };
      replace(next);
      return { status: 200, body: next };
    },
    delayMs: 500,
  },
]);
