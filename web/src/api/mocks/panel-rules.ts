import type {
  AppliesToKind,
  IntensityLimitValues,
  ListOption,
  Rule,
  RuleListItem,
  RuleType,
  ThresholdValues,
} from '../panel-rules.ts';
import { MOCK_ROLE_KEY } from './auth.ts';
import { registerMocks, type MockRequest, type MockResponse } from './registry.ts';

// Mocks of the "panel-rules" area (docs/api/panel-rules.md). The data is the sample day of ekranlar.md § 1.1: eight
// rules (six red flags, the threshold with a pending 2nd version, one draft intensity limit) and the two lists.
//
// How to reach every state (dev only; the choice is remembered in localStorage `fizyoplan.mockRules`, `?mockRules=none`
// clears it; add it to any page address once, e.g. /panel/klinik-kurallar?mockRules=slow):
//   slow          every answer takes 3 s: the loading skeletons (XP-5c, XP-8f)
//   error         no connection: the GE-1b box (XP-5d)
//   server-error  server error: the GE-1c box
//   conflict      the next save or approval finds a newer version saved by someone else (XP-4f box, "Yine de kaydet")
//   invalid       the next save is refused with field errors (server-side messages under the fields)
// Other states: no result = search "xyz" on XP-5; a rule that does not exist = /panel/klinik-kurallar/yok;
// admin view (no "Onayla", "Onaylamayı yalnız uzman yapabilir.") = `?mockRole=admin`; expert = `?mockRole=expert`.
// Every change lives in memory: a page reload brings the sample data back.

const SCENARIO_KEY = 'fizyoplan.mockRules';

function scenario(): string {
  const fromQuery = new URLSearchParams(window.location.search).get('mockRules');
  if (fromQuery !== null) {
    if (fromQuery === '' || fromQuery === 'none') window.localStorage.removeItem(SCENARIO_KEY);
    else window.localStorage.setItem(SCENARIO_KEY, fromQuery);
  }
  return window.localStorage.getItem(SCENARIO_KEY) ?? '';
}

function currentRole(): string {
  return window.localStorage.getItem(MOCK_ROLE_KEY) ?? 'user';
}

interface Person {
  displayName: string;
}

interface VersionRecord {
  version: number;
  description: string;
  values: Rule['values'];
  savedBy: Person;
  savedAt: string;
  approvedBy: Person | null;
  approvedAt: string | null;
}

interface RuleRecord {
  ruleKey: string;
  type: RuleType;
  versions: VersionRecord[];
}

const ELIF: Person = { displayName: 'Dr. Fzt. Elif Kara' };
const DENIZ: Person = { displayName: 'Fzt. Deniz Uçar' };
const KEREM: Person = { displayName: 'Kerem Aydın' };

const CHRONIC: ListOption[] = [
  { key: 'lumbar_disc_herniation', label: 'Bel fıtığı' },
  { key: 'cervical_disc_herniation', label: 'Boyun fıtığı' },
  { key: 'osteoporosis', label: 'Kemik erimesi (osteoporoz)' },
  { key: 'rheumatoid_arthritis', label: 'Romatoid artrit' },
];

const RED_FLAGS: ListOption[] = [
  { key: 'night_pain', label: 'Geceleri geçmeyen ağrı' },
  { key: 'groin_numbness', label: 'Kasık bölgesinde uyuşma' },
  { key: 'unexplained_weight_loss', label: 'Nedeni bilinmeyen kilo kaybı' },
  { key: 'fever_with_pain', label: 'Ateşle birlikte ağrı' },
  { key: 'leg_weakness', label: 'Bacakta ilerleyen güçsüzlük' },
  { key: 'bladder_bowel', label: 'İdrar ya da dışkı kaçırma' },
];

function seed(): RuleRecord[] {
  const redFlags: RuleRecord[] = RED_FLAGS.map((symptom) => ({
    ruleKey: `red_flag.${symptom.key}`,
    type: 'red_flag',
    versions: [
      {
        version: 1,
        description: symptom.label,
        values: { symptom },
        savedBy: ELIF,
        savedAt: '2027-03-01T08:50:00.000Z',
        approvedBy: ELIF,
        approvedAt: '2027-03-01T09:00:00.000Z',
      },
    ],
  }));
  const threshold: RuleRecord = {
    ruleKey: 'threshold.default',
    type: 'threshold',
    versions: [
      {
        version: 1,
        description: 'Planı durduran ağrı ve zorluk eşiği',
        values: { painThreshold: 7, difficultyThreshold: 9 } satisfies ThresholdValues,
        savedBy: ELIF,
        savedAt: '2027-03-01T08:55:00.000Z',
        approvedBy: ELIF,
        approvedAt: '2027-03-01T09:00:00.000Z',
      },
      {
        version: 2,
        description: 'Planı durduran ağrı ve zorluk eşiği',
        values: { painThreshold: 7, difficultyThreshold: 8 } satisfies ThresholdValues,
        savedBy: DENIZ,
        savedAt: '2027-04-06T07:15:00.000Z',
        approvedBy: null,
        approvedAt: null,
      },
    ],
  };
  const intensity: RuleRecord = {
    ruleKey: 'intensity_limit.osteoporosis_max_sets',
    type: 'intensity_limit',
    versions: [
      {
        version: 1,
        description: 'Kemik erimesi olanlarda set sayısı en çok 2',
        values: {
          appliesTo: { kind: 'chronic_condition', key: 'osteoporosis', label: 'Kemik erimesi (osteoporoz)' },
          limits: { maxSets: 2, maxReps: null, maxDurationSeconds: null },
        } satisfies IntensityLimitValues,
        savedBy: KEREM,
        savedAt: '2027-03-29T10:30:00.000Z',
        approvedBy: null,
        approvedAt: null,
      },
    ],
  };
  return [...redFlags, threshold, intensity];
}

let store: RuleRecord[] = seed();
let createdCount = 0;

const TYPE_ORDER: RuleType[] = ['red_flag', 'threshold', 'intensity_limit'];

function newest(record: RuleRecord): VersionRecord {
  return record.versions[record.versions.length - 1]!;
}

// The version in force: the newest approved one, else the newest draft (K-18)
function inForce(record: RuleRecord): VersionRecord {
  return [...record.versions].reverse().find((version) => version.approvedBy !== null) ?? newest(record);
}

function toRule(record: RuleRecord, version: VersionRecord): Rule {
  const force = inForce(record);
  return {
    ruleKey: record.ruleKey,
    type: record.type,
    description: version.description,
    version: version.version,
    approved: version.approvedBy !== null,
    approvedBy: version.approvedBy,
    approvedAt: version.approvedAt,
    savedBy: version.savedBy,
    savedAt: version.savedAt,
    values: version.values,
    inForce: {
      version: force.version,
      isDraft: force.approvedBy === null,
      description: force.description,
      approvedBy: force.approvedBy,
      approvedAt: force.approvedAt,
      values: force.values,
    },
  } as Rule;
}

function toItem(record: RuleRecord): RuleListItem {
  const latest = newest(record);
  const force = inForce(record);
  return {
    ruleKey: record.ruleKey,
    description: latest.description,
    approved: latest.approvedBy !== null,
    version: latest.version,
    inForceVersion: force.version,
    inForceIsDraft: force.approvedBy === null,
    updatedAt: latest.savedAt,
  };
}

const NOW_OFFSET_MS = 4 * 60 * 1000;

// "Someone else saved a newer version while the page was open" (scenario `conflict`)
function saveSomeoneElsesVersion(record: RuleRecord): void {
  const latest = newest(record);
  record.versions.push({
    ...latest,
    version: latest.version + 1,
    description: `${latest.description} (güncellendi)`.slice(0, 500),
    savedBy: DENIZ,
    savedAt: new Date(Date.now() - NOW_OFFSET_MS).toISOString(),
    approvedBy: null,
    approvedAt: null,
  });
}

function forbidden(): MockResponse {
  return { status: 403, body: { code: 'ERR_FORBIDDEN' } };
}

// Scenarios that apply to every endpoint; null = answer normally
function scenarioFailure(): MockResponse | null {
  const current = scenario();
  if (current === 'error') return { status: 400 };
  if (current === 'server-error') return { status: 500, body: { code: 'ERR_INTERNAL' } };
  return null;
}

// Scenario `slow`: the answer comes after 3 s, so the loading skeleton (shown after 1 s) can be seen
function withSlow(respond: (request: MockRequest) => MockResponse): (request: MockRequest) => Promise<MockResponse> {
  return async (request) => {
    if (scenario() === 'slow') {
      await new Promise((resolve) => {
        setTimeout(resolve, 3000);
      });
    }
    return respond(request);
  };
}

function guard(): MockResponse | null {
  if (currentRole() === 'user') return forbidden();
  return scenarioFailure();
}

interface Body {
  type?: string;
  description?: unknown;
  painThreshold?: unknown;
  difficultyThreshold?: unknown;
  symptom?: unknown;
  appliesTo?: { kind?: unknown; key?: unknown };
  limits?: { maxSets?: unknown; maxReps?: unknown; maxDurationSeconds?: unknown };
  baseVersion?: unknown;
}

function whole(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

const REGIONS = ['lower_back', 'neck', 'shoulder', 'knee'];
const LEVELS = ['low', 'medium', 'high'];

function appliesLabel(kind: AppliesToKind, key: string): string | null {
  return kind === 'chronic_condition' ? (CHRONIC.find((item) => item.key === key)?.label ?? null) : null;
}

// The checks of docs/api/panel-rules.md; the answer is the server's `fields`
function validate(body: Body, type: RuleType): Record<string, 'required' | 'invalid' | 'too_small' | 'too_big'> {
  const fields: Record<string, 'required' | 'invalid' | 'too_small' | 'too_big'> = {};
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (description === '') fields.description = 'required';
  else if (description.length > 500) fields.description = 'too_big';
  if (type === 'threshold') {
    if (!whole(body.painThreshold, 0, 10)) fields.painThreshold = 'invalid';
    if (!whole(body.difficultyThreshold, 0, 10)) fields.difficultyThreshold = 'invalid';
  }
  if (type === 'intensity_limit') {
    const kind = body.appliesTo?.kind;
    const key = body.appliesTo?.key;
    if (!APPLIES.includes(kind as string)) fields['appliesTo.kind'] = 'invalid';
    else if (
      (kind === 'chronic_condition' && !CHRONIC.some((item) => item.key === key)) ||
      (kind === 'region' && !REGIONS.includes(key as string)) ||
      (kind === 'activity_level' && !LEVELS.includes(key as string))
    ) {
      fields['appliesTo.key'] = 'invalid';
    }
    const { maxSets, maxReps, maxDurationSeconds } = body.limits ?? {};
    if (maxSets === undefined && maxReps === undefined && maxDurationSeconds === undefined) fields.limits = 'invalid';
    if (maxSets !== undefined && !whole(maxSets, 1, 999)) fields['limits.maxSets'] = 'invalid';
    if (maxReps !== undefined && !whole(maxReps, 1, 999)) fields['limits.maxReps'] = 'invalid';
    if (maxDurationSeconds !== undefined && !whole(maxDurationSeconds, 1, 3600)) fields['limits.maxDurationSeconds'] = 'invalid';
  }
  return fields;
}

const APPLIES = ['chronic_condition', 'region', 'activity_level'];

function valuesFromBody(body: Body, type: RuleType, previous?: VersionRecord): Rule['values'] {
  if (type === 'threshold') {
    return { painThreshold: Number(body.painThreshold), difficultyThreshold: Number(body.difficultyThreshold) };
  }
  if (type === 'red_flag') return (previous?.values ?? { symptom: RED_FLAGS[0]! }) as Rule['values'];
  const kind = body.appliesTo?.kind as AppliesToKind;
  const key = String(body.appliesTo?.key);
  const limits = body.limits ?? {};
  return {
    appliesTo: { kind, key, label: appliesLabel(kind, key) },
    limits: {
      maxSets: typeof limits.maxSets === 'number' ? limits.maxSets : null,
      maxReps: typeof limits.maxReps === 'number' ? limits.maxReps : null,
      maxDurationSeconds: typeof limits.maxDurationSeconds === 'number' ? limits.maxDurationSeconds : null,
    },
  };
}

function findRecord(ruleKey: string): RuleRecord | undefined {
  return store.find((record) => record.ruleKey === ruleKey);
}

const notFound: MockResponse = { status: 404, body: { code: 'ERR_NOT_FOUND' } };

function listAnswer(request: MockRequest): MockResponse {
  const failure = guard();
  if (failure) return failure;
  const q = (request.query.get('q') ?? '').trim().toLocaleLowerCase('tr');
  const approval = request.query.get('approval') ?? 'all';
  const matches = store.filter((record) => {
    const latest = newest(record);
    if (q !== '' && !latest.description.toLocaleLowerCase('tr').includes(q)) return false;
    if (approval === 'pending') return latest.approvedBy === null;
    if (approval === 'approved') return latest.approvedBy !== null;
    return true;
  });
  const sections = TYPE_ORDER.map((type) => {
    const items = matches
      .filter((record) => record.type === type)
      .map(toItem)
      .sort((a, b) => a.description.localeCompare(b.description, 'tr'));
    return { type, count: items.length, items };
  });
  return {
    status: 200,
    body: {
      summary: {
        total: store.length,
        pending: store.filter((record) => newest(record).approvedBy === null).length,
      },
      sections,
      lists: {
        chronicConditions: { approved: true, items: CHRONIC },
        redFlags: { approved: true, items: RED_FLAGS },
      },
    },
  };
}

registerMocks([
  {
    method: 'GET',
    path: '/panel/rules',
    respond: withSlow(listAnswer),
  },
  {
    method: 'GET',
    path: '/panel/rules/:ruleKey',
    respond: withSlow((request) => {
      const failure = guard();
      if (failure) return failure;
      const record = findRecord(request.params.ruleKey!);
      if (!record) return notFound;
      const wanted = Number(request.query.get('version'));
      const version = request.query.has('version')
        ? record.versions.find((candidate) => candidate.version === wanted)
        : newest(record);
      if (!version) return notFound;
      return { status: 200, body: toRule(record, version) };
    }),
  },
  {
    method: 'POST',
    path: '/panel/rules',
    respond: withSlow((request) => {
      const failure = guard();
      if (failure) return failure;
      const body = (request.body ?? {}) as Body;
      if (body.type !== 'intensity_limit') return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields: { type: 'invalid' } } };
      const fields = scenario() === 'invalid' ? { description: 'invalid' as const } : validate(body, 'intensity_limit');
      if (Object.keys(fields).length > 0) return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields } };
      createdCount += 1;
      const record: RuleRecord = {
        ruleKey: `intensity_limit.custom_${createdCount}`,
        type: 'intensity_limit',
        versions: [
          {
            version: 1,
            description: String(body.description).trim(),
            values: valuesFromBody(body, 'intensity_limit'),
            savedBy: currentRole() === 'admin' ? KEREM : DENIZ,
            savedAt: new Date().toISOString(),
            approvedBy: null,
            approvedAt: null,
          },
        ],
      };
      store = [...store, record];
      return { status: 201, body: toRule(record, newest(record)) };
    }),
  },
  {
    method: 'PUT',
    path: '/panel/rules/:ruleKey',
    respond: withSlow((request) => {
      const failure = guard();
      if (failure) return failure;
      const record = findRecord(request.params.ruleKey!);
      if (!record) return notFound;
      const body = (request.body ?? {}) as Body;
      if (body.type !== record.type) return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields: { type: 'invalid' } } };
      if (scenario() === 'invalid') {
        window.localStorage.removeItem(SCENARIO_KEY);
        return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields: { description: 'invalid' } } };
      }
      const fields = validate(body, record.type);
      if (Object.keys(fields).length > 0) return { status: 400, body: { code: 'ERR_INVALID_INPUT', fields } };
      // The version conflict: the first save after `?mockRules=conflict` finds a newer version, then it works again
      if (scenario() === 'conflict') {
        window.localStorage.removeItem(SCENARIO_KEY);
        saveSomeoneElsesVersion(record);
      }
      const latest = newest(record);
      if (body.baseVersion !== latest.version) {
        const conflict = { currentVersion: latest.version, savedBy: latest.savedBy, savedAt: latest.savedAt };
        return { status: 409, body: { code: 'ERR_VERSION_CONFLICT', conflict } };
      }
      record.versions.push({
        version: latest.version + 1,
        description: String(body.description).trim(),
        values: valuesFromBody(body, record.type, latest),
        savedBy: currentRole() === 'admin' ? KEREM : DENIZ,
        savedAt: new Date().toISOString(),
        approvedBy: null,
        approvedAt: null,
      });
      return { status: 200, body: toRule(record, newest(record)) };
    }),
  },
  {
    method: 'POST',
    path: '/panel/rules/:ruleKey/approve',
    respond: withSlow((request) => {
      const failure = guard();
      if (failure) return failure;
      // Only an expert approves (K-18)
      if (currentRole() !== 'expert') return forbidden();
      const record = findRecord(request.params.ruleKey!);
      if (!record) return notFound;
      if (scenario() === 'conflict') {
        window.localStorage.removeItem(SCENARIO_KEY);
        saveSomeoneElsesVersion(record);
      }
      const latest = newest(record);
      const body = (request.body ?? {}) as Body;
      if (body.baseVersion !== latest.version) {
        const conflict = { currentVersion: latest.version, savedBy: latest.savedBy, savedAt: latest.savedAt };
        return { status: 409, body: { code: 'ERR_VERSION_CONFLICT', conflict } };
      }
      if (latest.approvedBy !== null) return { status: 409, body: { code: 'ERR_INVALID_STATE' } };
      latest.approvedBy = ELIF;
      latest.approvedAt = new Date().toISOString();
      return { status: 200, body: toRule(record, latest) };
    }),
  },
]);
