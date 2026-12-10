import { z } from 'zod';
import { versionConflictResponse } from '../panel-exercises/contract.js';

// Contract of docs/api/panel-rules.md (KAPSAM § 4.6 K-16, K-18, § 6, § 9.3 XP-5, XP-6, XP-8). Pure schemas: no
// imports from feature code. Requests are plain z.object, so a stray `role`, `approved` or `version` key is dropped
// and never read (K-2); `baseVersion` and `type` are only compared with what is stored, never written.

export const RULE_TYPES = ['red_flag', 'threshold', 'intensity_limit'] as const;
export const PAIN_REGIONS = ['lower_back', 'neck', 'shoulder', 'knee'] as const;
export const ACTIVITY_LEVELS = ['low', 'medium', 'high'] as const;
export const APPLIES_TO_KINDS = ['chronic_condition', 'region', 'activity_level'] as const;

const isoTime = z.iso.datetime();
const version = z.number().int().min(1);
const person = z.strictObject({ displayName: z.string() });
const listEntry = z.strictObject({ key: z.string(), label: z.string() });

// ---------- requests ----------

export const ruleKeyParams = z.object({ ruleKey: z.string().min(1).max(100) });

/** XP-5 filters. No paging: the rule count is small. */
export const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  approval: z.enum(['all', 'pending', 'approved']).default('all'),
});

/** XP-8 "open this version in a new tab" (K-16). Without it the newest saved version is read. */
export const detailQuery = z.object({ version: z.coerce.number().int().min(1).optional() });

const description = z.string().trim().min(1).max(500);
const score = z.number().int().min(0).max(10);
// DECISION: upper caps on the intensity limits — 999 sets / 999 reps / 3600 s over no cap because a larger value
// can never bind a plan and is most likely a typo; KAPSAM § 6 silent.
const limit = (max: number) => z.number().int().min(1).max(max);

const appliesTo = z
  .object({ kind: z.enum(APPLIES_TO_KINDS), key: z.string().trim().min(1).max(60) })
  .superRefine((value, ctx) => {
    const allowed: readonly string[] | null =
      value.kind === 'region' ? PAIN_REGIONS : value.kind === 'activity_level' ? ACTIVITY_LEVELS : null;
    // A chronic-condition key is checked against the specialist list by the server
    if (allowed && !allowed.includes(value.key)) ctx.addIssue({ code: 'custom', path: ['key'] });
  });

const limits = z
  .object({
    maxSets: limit(999).optional(),
    maxReps: limit(999).optional(),
    maxDurationSeconds: limit(3600).optional(),
  })
  .refine((value) => Object.values(value).some((entry) => entry !== undefined));

const thresholdFields = {
  type: z.literal('threshold'),
  description,
  painThreshold: score,
  difficultyThreshold: score,
};
const redFlagFields = {
  type: z.literal('red_flag'),
  description,
  // DECISION: the symptom of a red-flag rule cannot be changed by an edit (one rule per list item, K-18): the field
  // is sent and compared, a different value is `invalid`; KAPSAM silent.
  symptom: z.string().trim().min(1).max(60),
};
const intensityFields = { type: z.literal('intensity_limit'), description, appliesTo, limits };

/** XP-6b: only an intensity limit can be created (K-18). The rule key is made by the server. */
export const createRuleBody = z.object(intensityFields);

/**
 * XP-6a: edit. `type` must equal the stored type (the type never changes, K-18) and selects the other fields;
 * `baseVersion` is the version the form was opened on (K-16 version conflict).
 */
export const updateRuleBody = z.discriminatedUnion('type', [
  z.object({ ...thresholdFields, baseVersion: version }),
  z.object({ ...redFlagFields, baseVersion: version }),
  z.object({ ...intensityFields, baseVersion: version }),
]);

/** XP-8 "Onayla": the version the expert read; approving a newer, unseen version is refused. */
export const approveRuleBody = z.object({ baseVersion: version });

// ---------- responses ----------

const thresholdValues = z.strictObject({ painThreshold: score, difficultyThreshold: score });
const redFlagValues = z.strictObject({ symptom: listEntry });
const intensityValues = z.strictObject({
  appliesTo: z.strictObject({
    kind: z.enum(APPLIES_TO_KINDS),
    key: z.string(),
    // Specialist label for a chronic condition; null for region and activity level (the web names them)
    label: z.string().nullable(),
  }),
  limits: z.strictObject({
    maxSets: z.number().int().nullable(),
    maxReps: z.number().int().nullable(),
    maxDurationSeconds: z.number().int().nullable(),
  }),
});
export const ruleListItem = z.strictObject({
  ruleKey: z.string(),
  description: z.string(),
  // The newest saved version is approved
  approved: z.boolean(),
  version,
  // The version the plans use: newest approved, else the newest draft (K-18)
  inForceVersion: version,
  inForceIsDraft: z.boolean(),
  updatedAt: isoTime,
});

const section = z.strictObject({
  type: z.enum(RULE_TYPES),
  count: z.number().int().min(0),
  items: z.array(ruleListItem),
});
const listBlock = z.strictObject({ approved: z.boolean(), items: z.array(listEntry) });

export const listResponse = z.strictObject({
  // Whole rule set, ignoring the filters: "8 kural · 2'si onay bekliyor"
  summary: z.strictObject({ total: z.number().int().min(0), pending: z.number().int().min(0) }),
  // Always the three types in this order; the page hides an empty section
  sections: z.tuple([
    section.extend({ type: z.literal('red_flag') }),
    section.extend({ type: z.literal('threshold') }),
    section.extend({ type: z.literal('intensity_limit') }),
  ]),
  // Read-only lists (K-18): the page shows them as they are
  lists: z.strictObject({ chronicConditions: listBlock, redFlags: listBlock }),
});

// The answer is a union discriminated by the rule type: `values` and `inForce.values` have the shape of that type.
function ruleVariant<T extends (typeof RULE_TYPES)[number], V extends z.ZodType>(type: T, valuesSchema: V) {
  return z.strictObject({
    ruleKey: z.string(),
    type: z.literal(type),
    description: z.string(),
    version,
    approved: z.boolean(),
    approvedBy: person.nullable(),
    approvedAt: isoTime.nullable(),
    savedBy: person.nullable(),
    savedAt: isoTime,
    values: valuesSchema,
    // What the plans use now. When it is this very version, `inForce.version` equals `version` and nothing differs;
    // otherwise the page shows the change (XP-8a "Onay bekleyen değişiklik").
    inForce: z.strictObject({
      version,
      isDraft: z.boolean(),
      description: z.string(),
      approvedBy: person.nullable(),
      approvedAt: isoTime.nullable(),
      values: valuesSchema,
    }),
  });
}

export const ruleResponse = z.discriminatedUnion('type', [
  ruleVariant('threshold', thresholdValues),
  ruleVariant('red_flag', redFlagValues),
  ruleVariant('intensity_limit', intensityValues),
]);

export { versionConflictResponse };

export type ListQuery = z.infer<typeof listQuery>;
export type CreateRuleBody = z.infer<typeof createRuleBody>;
export type UpdateRuleBody = z.infer<typeof updateRuleBody>;
export type ApproveRuleBody = z.infer<typeof approveRuleBody>;
export type ListResponse = z.infer<typeof listResponse>;
export type RuleResponse = z.infer<typeof ruleResponse>;

/** The exact JSON of docs/api/panel-rules.md (checked by tests/contracts/panel-rules.test.ts). */
export const examples = {
  listQuery: { approval: 'pending' },
  list: {
    summary: { total: 8, pending: 2 },
    sections: [
      { type: 'red_flag', count: 0, items: [] },
      {
        type: 'threshold',
        count: 1,
        items: [
          {
            ruleKey: 'threshold.default',
            description: 'Planı durduran ağrı ve zorluk eşiği',
            approved: false,
            version: 2,
            inForceVersion: 1,
            inForceIsDraft: false,
            updatedAt: '2027-04-06T07:15:00.000Z',
          },
        ],
      },
      {
        type: 'intensity_limit',
        count: 1,
        items: [
          {
            ruleKey: 'intensity_limit.osteoporosis_max_sets',
            description: 'Kemik erimesi olanlarda set sayısı en çok 2',
            approved: false,
            version: 1,
            inForceVersion: 1,
            inForceIsDraft: true,
            updatedAt: '2027-03-29T10:30:00.000Z',
          },
        ],
      },
    ],
    lists: {
      chronicConditions: {
        approved: false,
        items: [
          { key: 'lumbar_disc_herniation', label: 'Bel fıtığı' },
          { key: 'cervical_disc_herniation', label: 'Boyun fıtığı' },
          { key: 'osteoporosis', label: 'Kemik erimesi (osteoporoz)' },
          { key: 'rheumatoid_arthritis', label: 'Romatoid artrit' },
        ],
      },
      redFlags: {
        approved: false,
        items: [
          { key: 'night_pain', label: 'Geceleri geçmeyen ağrı' },
          { key: 'groin_numbness', label: 'Kasık bölgesinde uyuşma' },
        ],
      },
    },
  },
  thresholdPending: {
    ruleKey: 'threshold.default',
    type: 'threshold',
    description: 'Planı durduran ağrı ve zorluk eşiği',
    version: 2,
    approved: false,
    approvedBy: null,
    approvedAt: null,
    savedBy: { displayName: 'Fzt. Deniz Uçar' },
    savedAt: '2027-04-06T07:15:00.000Z',
    values: { painThreshold: 7, difficultyThreshold: 8 },
    inForce: {
      version: 1,
      isDraft: false,
      description: 'Planı durduran ağrı ve zorluk eşiği',
      approvedBy: { displayName: 'Dr. Fzt. Elif Kara' },
      approvedAt: '2027-03-01T09:00:00.000Z',
      values: { painThreshold: 7, difficultyThreshold: 9 },
    },
  },
  redFlagApproved: {
    ruleKey: 'red_flag.night_pain',
    type: 'red_flag',
    description: 'Geceleri geçmeyen ağrı',
    version: 1,
    approved: true,
    approvedBy: { displayName: 'Dr. Fzt. Elif Kara' },
    approvedAt: '2027-03-01T09:00:00.000Z',
    savedBy: { displayName: 'Dr. Fzt. Elif Kara' },
    savedAt: '2027-03-01T08:50:00.000Z',
    values: { symptom: { key: 'night_pain', label: 'Geceleri geçmeyen ağrı' } },
    inForce: {
      version: 1,
      isDraft: false,
      description: 'Geceleri geçmeyen ağrı',
      approvedBy: { displayName: 'Dr. Fzt. Elif Kara' },
      approvedAt: '2027-03-01T09:00:00.000Z',
      values: { symptom: { key: 'night_pain', label: 'Geceleri geçmeyen ağrı' } },
    },
  },
  intensityDraft: {
    ruleKey: 'intensity_limit.osteoporosis_max_sets',
    type: 'intensity_limit',
    description: 'Kemik erimesi olanlarda set sayısı en çok 2',
    version: 1,
    approved: false,
    approvedBy: null,
    approvedAt: null,
    savedBy: { displayName: 'Kerem Aydın' },
    savedAt: '2027-03-29T10:30:00.000Z',
    values: {
      appliesTo: { kind: 'chronic_condition', key: 'osteoporosis', label: 'Kemik erimesi (osteoporoz)' },
      limits: { maxSets: 2, maxReps: null, maxDurationSeconds: null },
    },
    inForce: {
      version: 1,
      isDraft: true,
      description: 'Kemik erimesi olanlarda set sayısı en çok 2',
      approvedBy: null,
      approvedAt: null,
      values: {
        appliesTo: { kind: 'chronic_condition', key: 'osteoporosis', label: 'Kemik erimesi (osteoporoz)' },
        limits: { maxSets: 2, maxReps: null, maxDurationSeconds: null },
      },
    },
  },
  createBody: {
    type: 'intensity_limit',
    description: 'Diz ağrısında süreli egzersizler en çok 30 sn',
    appliesTo: { kind: 'region', key: 'knee' },
    limits: { maxDurationSeconds: 30 },
  },
  updateThresholdBody: {
    type: 'threshold',
    description: 'Planı durduran ağrı ve zorluk eşiği',
    painThreshold: 7,
    difficultyThreshold: 8,
    baseVersion: 1,
  },
  approveBody: { baseVersion: 2 },
  versionConflict: {
    code: 'ERR_VERSION_CONFLICT',
    conflict: { currentVersion: 2, savedBy: { displayName: 'Fzt. Deniz Uçar' }, savedAt: '2027-04-06T07:15:00.000Z' },
  },
} satisfies Record<string, unknown>;
