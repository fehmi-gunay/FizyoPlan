import { z } from 'zod';

// Contract of docs/api/panel-exercises.md (KAPSAM § 4.6 K-16, K-17, § 6, § 9.3 XP-3, XP-4, XP-7). Pure schemas: no
// imports from feature code. Requests are plain z.object, so a stray `role`, `approved` or `version` key is dropped
// and never read (K-2); `baseVersion` is only compared with the stored version, never written.

export const EXERCISE_REGIONS = ['lower_back', 'neck', 'shoulder', 'knee'] as const;
export const EXERCISE_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export const EXERCISE_MEASURES = ['reps', 'duration'] as const;

const isoTime = z.iso.datetime();
const id = z.number().int().positive();
const version = z.number().int().min(1);

// ---------- requests ----------

export const exerciseIdParams = z.object({ id: z.coerce.number().int().positive() });

/** XP-3 filters. Defaults: all approval states, name A -> Z, page 1 of 20. */
export const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  region: z.enum(EXERCISE_REGIONS).optional(),
  difficulty: z.enum(EXERCISE_DIFFICULTIES).optional(),
  approval: z.enum(['all', 'pending', 'approved']).default('all'),
  sort: z.enum(['name', 'updatedAt']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

/** XP-7 "open this version in a new tab" (K-16). Without it the current (highest) version is read. */
export const detailQuery = z.object({ version: z.coerce.number().int().min(1).optional() });

// DECISION: upper caps on sets, reps and seconds — chose 999 / 999 / 3600 over no cap because the database column is
// a 32-bit int and an absurd value is more likely a typo; KAPSAM § 6 silent.
const positive = (max: number) => z.number().int().min(1).max(max);
function range(max: number) {
  return z
    .object({ min: positive(max), max: positive(max) })
    .superRefine((value, ctx) => {
      // "En az değer en çok değerden büyük olamaz": both boxes are marked
      if (value.min > value.max) {
        ctx.addIssue({ code: 'custom', path: ['min'] });
        ctx.addIssue({ code: 'custom', path: ['max'] });
      }
    });
}

// https only (KAPSAM § 6); 500 = column length
const videoUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (!value.startsWith('https://')) return false;
    try {
      return new URL(value).hostname.length > 0;
    } catch {
      return false;
    }
  });

const exerciseFields = {
  name: z.string().trim().min(1).max(100),
  region: z.enum(EXERCISE_REGIONS),
  difficulty: z.enum(EXERCISE_DIFFICULTIES),
  description: z.string().trim().min(1).max(2000),
  // One step per line; the user sees a numbered list
  // DECISION: steps limit 10000 characters — chose a cap over unlimited because the column is TEXT and a cap keeps
  // answers small; KAPSAM § 6 silent.
  steps: z.string().trim().min(1).max(10000),
  videoUrl,
  // The measure of the exercise (KAPSAM § 6, K-8): the sets range and the range of this measure are required
  measure: z.enum(EXERCISE_MEASURES),
  sets: range(999),
  // Only the chosen measure's range is read; the other one is stored as null whatever was sent
  reps: range(999).nullish(),
  duration: range(3600).nullish(),
  // Chronic-condition keys from `GET /options`; an empty array is "Hiçbiri"
  // Each key once: a duplicate is `invalid`
  contraindications: z
    .array(z.string().min(1).max(60))
    .max(100)
    .refine((keys) => new Set(keys).size === keys.length),
};

// DECISION: a range sent for the measure the exercise does not use is ignored and stored as null (not a rejection) —
// chose ignore over reject because the form hides that range and an old client may still send it; KAPSAM § 6 silent.
function dropUnusedRange(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw;
  const body = raw as Record<string, unknown>;
  if (body['measure'] !== 'reps' && body['measure'] !== 'duration') return raw;
  const other = body['measure'] === 'reps' ? 'duration' : 'reps';
  return { ...body, [other]: null };
}

/** The chosen measure's range must be present; a missing one is `required` like any missing field. */
function requireOwnRange(body: { measure: 'reps' | 'duration'; reps?: unknown; duration?: unknown }, ctx: z.RefinementCtx) {
  const key = body.measure === 'reps' ? 'reps' : 'duration';
  if (body[key] === null || body[key] === undefined) {
    ctx.addIssue({ code: 'invalid_type', expected: 'object', path: [key], input: undefined });
  }
}

type RangeValue = { min: number; max: number };
function normalizeRanges<T extends { reps?: RangeValue | null | undefined; duration?: RangeValue | null | undefined }>(body: T) {
  return { ...body, reps: body.reps ?? null, duration: body.duration ?? null };
}

/** XP-4 form values: the body of create and, with `baseVersion`, of update. */
export const exerciseBody = z
  .preprocess(dropUnusedRange, z.object(exerciseFields).superRefine(requireOwnRange))
  .transform(normalizeRanges);

export const updateExerciseBody = z
  .preprocess(
    dropUnusedRange,
    // The version number the form was opened on. Compared with the current version; a difference answers
    // ERR_VERSION_CONFLICT. "Yine de kaydet" sends the same body again with `baseVersion` = conflict.currentVersion.
    z.object({ ...exerciseFields, baseVersion: version }).superRefine(requireOwnRange),
  )
  .transform(normalizeRanges);

/** "Onayla": the version the expert looked at; approving a newer, unseen version is refused. */
export const approveExerciseBody = z.object({ baseVersion: version });

// ---------- responses ----------

const range2 = z.strictObject({ min: z.number().int(), max: z.number().int() });
// The range of the measure the exercise does not use is null (KAPSAM § 6, K-8)
const range2OrNull = range2.nullable();
const listEntry = z.strictObject({ key: z.string(), label: z.string() });

export const listItem = z.strictObject({
  id,
  name: z.string(),
  region: z.enum(EXERCISE_REGIONS),
  difficulty: z.enum(EXERCISE_DIFFICULTIES),
  // Current version is approved and approval was not removed
  approved: z.boolean(),
  version,
  updatedAt: isoTime,
});

export const listResponse = z.strictObject({
  items: z.array(listItem),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().min(0),
  // Whole library, ignoring the filters: "128 egzersiz · 3'ü onay bekliyor", chip "Onay bekleyen · 3"
  summary: z.strictObject({ total: z.number().int().min(0), pending: z.number().int().min(0) }),
});

export const optionsResponse = z.strictObject({ contraindications: z.array(listEntry) });

const decisionPerson = z.strictObject({ displayName: z.string() });

export const exerciseResponse = z.strictObject({
  id,
  // The version shown (the current one unless `?version=` asked for an older one)
  version,
  // The exercise's current (highest) version; differs from `version` when an older version was asked for
  currentVersion: version,
  name: z.string(),
  region: z.enum(EXERCISE_REGIONS),
  difficulty: z.enum(EXERCISE_DIFFICULTIES),
  description: z.string(),
  steps: z.string(),
  videoUrl: z.string(),
  measure: z.enum(EXERCISE_MEASURES),
  sets: range2,
  reps: range2OrNull,
  duration: range2OrNull,
  contraindications: z.array(listEntry),
  approval: z.strictObject({
    // This version is approved and approval was not removed since (K-16, K-17); removal is per exercise, so every
    // version reads as not approved while `approvalRemoved` is true
    approved: z.boolean(),
    // True after "Onayı kaldır" until an expert approves again: the exercise is locked in active plans (K-17)
    approvalRemoved: z.boolean(),
    // Who approved THIS version and when (kept while approval is removed; a new approval overwrites them); null if
    // this version was never approved
    approvedBy: decisionPerson.nullable(),
    approvedAt: isoTime.nullable(),
  }),
  // Newest version of the exercise that was ever approved, whichever version is shown; it can be this very version
  // (after "Onayı kaldır"). Null when no version was ever approved, or when this version is approved and current.
  lastApproved: z
    .strictObject({ version, approvedBy: decisionPerson, approvedAt: isoTime })
    .nullable(),
  savedBy: decisionPerson.nullable(),
  savedAt: isoTime,
  // Whole exercise, whichever version is shown: active plans per exercise version they use; locked ones included
  // while approval is removed
  activePlans: z.array(z.strictObject({ version, count: z.number().int().min(1) })),
});

/** 409 ERR_VERSION_CONFLICT: who saved which version and when (XP-4f), so the form can say it. */
export const versionConflictResponse = z.strictObject({
  code: z.literal('ERR_VERSION_CONFLICT'),
  conflict: z.strictObject({
    currentVersion: version,
    savedBy: decisionPerson.nullable(),
    savedAt: isoTime,
  }),
});

export type ListQuery = z.infer<typeof listQuery>;
export type ExerciseBody = z.output<typeof exerciseBody>;
export type UpdateExerciseBody = z.output<typeof updateExerciseBody>;
export type ApproveExerciseBody = z.infer<typeof approveExerciseBody>;
export type ListResponse = z.infer<typeof listResponse>;
export type OptionsResponse = z.infer<typeof optionsResponse>;
export type ExerciseResponse = z.infer<typeof exerciseResponse>;
export type VersionConflictResponse = z.infer<typeof versionConflictResponse>;

const bridge = {
  id: 12,
  version: 2,
  currentVersion: 2,
  name: 'Köprü kurma',
  region: 'lower_back',
  difficulty: 'medium',
  description: 'Sırtüstü yatarak kalçayı yukarı kaldırıp indirerek bel ve kalça kaslarını güçlendirir.',
  steps: 'Sırtüstü yatın, dizlerinizi bükün.\nAyaklarınız kalça genişliğinde yerde olsun.\nKalçanızı omuzlarınızla aynı hizaya gelene kadar kaldırın.\nBir saniye bekleyip yavaşça indirin.',
  videoUrl: 'https://video.fizyoplan.example/kopru-kurma.mp4',
  measure: 'reps',
  sets: { min: 2, max: 3 },
  reps: { min: 8, max: 15 },
  duration: null,
  contraindications: [{ key: 'lumbar_disc_herniation', label: 'Bel fıtığı' }],
  approval: {
    approved: true,
    approvalRemoved: false,
    approvedBy: { displayName: 'Dr. Fzt. Elif Kara' },
    approvedAt: '2027-02-26T08:15:00.000Z',
  },
  lastApproved: null,
  savedBy: { displayName: 'Dr. Fzt. Elif Kara' },
  savedAt: '2027-02-25T13:40:00.000Z',
  activePlans: [{ version: 2, count: 14 }],
} satisfies ExerciseResponse;

/** The exact JSON of docs/api/panel-exercises.md (checked by tests/contracts/panel-exercises.test.ts). */
export const examples = {
  listQuery: { approval: 'pending', page: 1, pageSize: 20 },
  list: {
    items: [
      {
        id: 31,
        name: 'Duvarda omuz kaydırma',
        region: 'shoulder',
        difficulty: 'easy',
        approved: false,
        version: 4,
        updatedAt: '2027-04-06T11:20:00.000Z',
      },
      {
        id: 12,
        name: 'Köprü kurma',
        region: 'lower_back',
        difficulty: 'medium',
        approved: true,
        version: 2,
        updatedAt: '2027-02-25T13:40:00.000Z',
      },
    ],
    page: 1,
    pageSize: 20,
    total: 2,
    summary: { total: 128, pending: 3 },
  },
  options: {
    contraindications: [
      { key: 'lumbar_disc_herniation', label: 'Bel fıtığı' },
      { key: 'cervical_disc_herniation', label: 'Boyun fıtığı' },
      { key: 'osteoporosis', label: 'Kemik erimesi (osteoporoz)' },
      { key: 'rheumatoid_arthritis', label: 'Romatoid artrit' },
    ],
  },
  exercise: bridge,
  pendingExercise: {
    id: 31,
    version: 4,
    currentVersion: 4,
    name: 'Duvarda omuz kaydırma',
    region: 'shoulder',
    difficulty: 'easy',
    description: 'Elleri duvarda yukarı kaydırarak omuz hareket açıklığını artırır.',
    steps: 'Duvara dönük durun.\nAvuçlarınızı omuz hizasında duvara koyun.\nEllerinizi yavaşça yukarı kaydırın.\nAğrı olmayan yerde durup geri inin.',
    videoUrl: 'https://video.fizyoplan.example/duvarda-omuz-kaydirma.mp4',
    measure: 'reps',
    sets: { min: 2, max: 3 },
    reps: { min: 8, max: 12 },
    duration: null,
    contraindications: [],
    approval: { approved: false, approvalRemoved: false, approvedBy: null, approvedAt: null },
    lastApproved: { version: 3, approvedBy: { displayName: 'Dr. Fzt. Elif Kara' }, approvedAt: '2027-03-02T09:00:00.000Z' },
    savedBy: { displayName: 'Kerem Aydın' },
    savedAt: '2027-04-06T11:20:00.000Z',
    activePlans: [{ version: 3, count: 5 }],
  },
  createBody: {
    name: 'Kapı aralığında göğüs esnetme',
    region: 'shoulder',
    difficulty: 'easy',
    description: 'Kapı aralığında göğüs kaslarını esneterek omuz duruşunu rahatlatır.',
    steps: 'Kapı aralığında durun.\nİki kolunuzu kapı pervazına dayayın.\nGöğsünüzü hafifçe öne verin ve bekleyin.',
    videoUrl: 'https://video.fizyoplan.example/kapi-gogus-esnetme.mp4',
    measure: 'duration',
    sets: { min: 2, max: 3 },
    duration: { min: 20, max: 40 },
    contraindications: ['osteoporosis'],
  },
  updateBody: {
    name: 'Köprü kurma',
    region: 'lower_back',
    difficulty: 'medium',
    description: 'Sırtüstü yatarak kalçayı yukarı kaldırıp indirerek bel ve kalça kaslarını güçlendirir.',
    steps: 'Sırtüstü yatın, dizlerinizi bükün.\nKalçanızı omuzlarınızla aynı hizaya gelene kadar kaldırın.\nBir saniye bekleyip yavaşça indirin.',
    videoUrl: 'https://video.fizyoplan.example/kopru-kurma.mp4',
    measure: 'reps',
    sets: { min: 2, max: 3 },
    reps: { min: 8, max: 15 },
    contraindications: ['lumbar_disc_herniation'],
    baseVersion: 2,
  },
  approveBody: { baseVersion: 4 },
  versionConflict: {
    code: 'ERR_VERSION_CONFLICT',
    conflict: { currentVersion: 3, savedBy: { displayName: 'Kerem Aydın' }, savedAt: '2027-04-07T06:41:00.000Z' },
  },
} satisfies Record<string, unknown>;
