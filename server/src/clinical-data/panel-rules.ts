import { randomBytes } from 'node:crypto';
import { asc, desc, eq } from 'drizzle-orm';
import { clinicalListItem } from '../db/schema/clinical-list-item.js';
import { clinicalRule } from '../db/schema/clinical-rule.js';
import { user } from '../db/schema/user.js';
import { AppError, type VersionConflict } from '../errors/app-error.js';
import { displayName } from './exercises.js';
import type { Db } from './read.js';
import type { ClinicalRuleRow } from './rows.js';
import { pickInForce } from './rules.js';

// Panel reads and writes of the clinical rules (İP-16a, KAPSAM § 4.6 K-16, K-18, § 6). A rule is identified by its
// `ruleKey` and has versions; an edit inserts version + 1 awaiting approval and never changes an older row. The version
// in force is the newest approved one, else the newest draft. Rules are never deleted and their type never changes.

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type Executor = Db | Tx;

export type RuleType = ClinicalRuleRow['type'];
interface Person {
  displayName: string;
}

export interface IntensityInput {
  description: string;
  appliesTo: { kind: 'chronic_condition' | 'region' | 'activity_level'; key: string };
  limits: { maxSets?: number | undefined; maxReps?: number | undefined; maxDurationSeconds?: number | undefined };
}

/** An edit by type; `baseVersion` is split off by the router. */
export type RuleEdit =
  | { type: 'threshold'; description: string; painThreshold: number; difficultyThreshold: number }
  | { type: 'red_flag'; description: string; symptom: string }
  | ({ type: 'intensity_limit' } & IntensityInput);

type Values =
  | { painThreshold: number; difficultyThreshold: number }
  | { symptom: { key: string; label: string } }
  | {
      appliesTo: { kind: IntensityInput['appliesTo']['kind']; key: string; label: string | null };
      limits: { maxSets: number | null; maxReps: number | null; maxDurationSeconds: number | null };
    };

export interface RuleDetail {
  ruleKey: string;
  type: RuleType;
  description: string;
  version: number;
  approved: boolean;
  approvedBy: Person | null;
  approvedAt: string | null;
  savedBy: Person | null;
  savedAt: string;
  values: Values;
  inForce: {
    version: number;
    isDraft: boolean;
    description: string;
    approvedBy: Person | null;
    approvedAt: string | null;
    values: Values;
  };
}

export interface RuleListFilters {
  q?: string | undefined;
  approval: 'all' | 'pending' | 'approved';
}

interface ListItem {
  ruleKey: string;
  description: string;
  approved: boolean;
  version: number;
  inForceVersion: number;
  inForceIsDraft: boolean;
  updatedAt: string;
}

export interface RuleList {
  summary: { total: number; pending: number };
  sections: { type: RuleType; count: number; items: ListItem[] }[];
  lists: Record<'chronicConditions' | 'redFlags', { approved: boolean; items: { key: string; label: string }[] }>;
}

const SECTION_ORDER: RuleType[] = ['red_flag', 'threshold', 'intensity_limit'];

async function readPerson(db: Executor, userId: number | null): Promise<Person | null> {
  if (userId === null) return null;
  const [row] = await db.select({ firstName: user.firstName, lastName: user.lastName }).from(user).where(eq(user.id, userId)).limit(1);
  return row ? { displayName: displayName(row) } : null;
}

async function readLabels(db: Executor, kind: 'chronic_condition' | 'red_flag') {
  return db
    .select()
    .from(clinicalListItem)
    .where(eq(clinicalListItem.kind, kind))
    .orderBy(asc(clinicalListItem.sortOrder), asc(clinicalListItem.id));
}

type Labels = { chronic: Map<string, string>; redFlag: Map<string, string> };

async function readLabelMaps(db: Executor): Promise<Labels> {
  const [chronic, redFlag] = await Promise.all([readLabels(db, 'chronic_condition'), readLabels(db, 'red_flag')]);
  return {
    chronic: new Map(chronic.map((item) => [item.itemKey, item.label])),
    redFlag: new Map(redFlag.map((item) => [item.itemKey, item.label])),
  };
}

const record = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
const numberOrNull = (value: unknown): number | null => (typeof value === 'number' ? value : null);
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Stored JSON → the API shape of its type (rule-data.ts). Never shows the JSON itself. */
function valuesOf(row: ClinicalRuleRow, labels: Labels): Values {
  const condition = record(row.condition);
  const constraint = record(row.constraint);
  if (row.type === 'threshold') {
    return { painThreshold: numberOrNull(constraint['painThreshold']) ?? 0, difficultyThreshold: numberOrNull(constraint['difficultyThreshold']) ?? 0 };
  }
  if (row.type === 'red_flag') {
    const key = text(condition['symptom']);
    return { symptom: { key, label: labels.redFlag.get(key) ?? key } };
  }
  const limits = {
    maxSets: numberOrNull(constraint['setsMax']),
    maxReps: numberOrNull(constraint['repsMax']),
    maxDurationSeconds: numberOrNull(constraint['durationMax']),
  };
  if (typeof condition['condition'] === 'string') {
    const key = condition['condition'];
    return { appliesTo: { kind: 'chronic_condition', key, label: labels.chronic.get(key) ?? key }, limits };
  }
  if (typeof condition['region'] === 'string') return { appliesTo: { kind: 'region', key: condition['region'], label: null }, limits };
  return { appliesTo: { kind: 'activity_level', key: text(condition['activityLevel']), label: null }, limits };
}

async function versionsOf(db: Executor, ruleKey: string): Promise<ClinicalRuleRow[]> {
  return db.select().from(clinicalRule).where(eq(clinicalRule.ruleKey, ruleKey)).orderBy(desc(clinicalRule.version));
}

async function toDetail(db: Executor, shown: ClinicalRuleRow, all: ClinicalRuleRow[]): Promise<RuleDetail> {
  const labels = await readLabelMaps(db);
  const [inForce] = pickInForce(all);
  const inForceRow = inForce!;
  const person = (row: ClinicalRuleRow) => readPerson(db, row.approvedBy);
  return {
    ruleKey: shown.ruleKey,
    type: shown.type,
    description: shown.description,
    version: shown.version,
    approved: shown.status === 'approved',
    approvedBy: shown.status === 'approved' ? await person(shown) : null,
    approvedAt: shown.status === 'approved' && shown.approvedAt ? shown.approvedAt.toISOString() : null,
    savedBy: await readPerson(db, shown.createdBy),
    savedAt: shown.createdAt.toISOString(),
    values: valuesOf(shown, labels),
    inForce: {
      version: inForceRow.version,
      isDraft: inForceRow.status !== 'approved',
      description: inForceRow.description,
      approvedBy: inForceRow.status === 'approved' ? await person(inForceRow) : null,
      approvedAt: inForceRow.status === 'approved' && inForceRow.approvedAt ? inForceRow.approvedAt.toISOString() : null,
      values: valuesOf(inForceRow, labels),
    },
  };
}

/** `version` undefined = the newest saved one. Null when the rule or the version does not exist. */
export async function readRuleDetail(db: Executor, ruleKey: string, version?: number): Promise<RuleDetail | null> {
  const all = await versionsOf(db, ruleKey);
  const newest = all[0];
  if (!newest) return null;
  const shown = version === undefined ? newest : all.find((row) => row.version === version);
  return shown ? toDetail(db, shown, all) : null;
}

export async function listRules(db: Db, filters: RuleListFilters): Promise<RuleList> {
  const rows = await db.select().from(clinicalRule).orderBy(asc(clinicalRule.ruleKey), desc(clinicalRule.version));
  const newestOf = new Map<string, ClinicalRuleRow>();
  const byKey = new Map<string, ClinicalRuleRow[]>();
  for (const row of rows) {
    if (!newestOf.has(row.ruleKey)) newestOf.set(row.ruleKey, row);
    byKey.set(row.ruleKey, [...(byKey.get(row.ruleKey) ?? []), row]);
  }
  const query = filters.q?.toLocaleLowerCase('tr');
  const items = new Map<RuleType, ListItem[]>(SECTION_ORDER.map((type) => [type, []]));
  let pending = 0;
  for (const [ruleKey, newest] of newestOf) {
    const approved = newest.status === 'approved';
    if (!approved) pending += 1;
    if (filters.approval === 'approved' && !approved) continue;
    if (filters.approval === 'pending' && approved) continue;
    if (query && !newest.description.toLocaleLowerCase('tr').includes(query)) continue;
    const [inForce] = pickInForce(byKey.get(ruleKey)!);
    items.get(newest.type)!.push({
      ruleKey,
      description: newest.description,
      approved,
      version: newest.version,
      inForceVersion: inForce!.version,
      inForceIsDraft: inForce!.status !== 'approved',
      updatedAt: newest.createdAt.toISOString(),
    });
  }
  const [chronic, redFlags] = await Promise.all([readLabels(db, 'chronic_condition'), readLabels(db, 'red_flag')]);
  const block = (list: typeof chronic) => ({
    // DECISION: an empty list counts as not approved — chose "not approved" over "approved" because nothing was
    // approved by an expert; KAPSAM silent.
    approved: list.length > 0 && list.every((item) => item.status === 'approved'),
    items: list.map((item) => ({ key: item.itemKey, label: item.label })),
  });
  return {
    summary: { total: newestOf.size, pending },
    sections: SECTION_ORDER.map((type) => {
      const sectionItems = items.get(type)!.sort((a, b) => a.description.localeCompare(b.description, 'tr'));
      return { type, count: sectionItems.length, items: sectionItems };
    }),
    lists: { chronicConditions: block(chronic), redFlags: block(redFlags) },
  };
}

/** The stored `condition` and `constraint` of an intensity limit (rule-data.ts). */
function intensityData(input: IntensityInput) {
  const { kind, key } = input.appliesTo;
  const condition = kind === 'chronic_condition' ? { condition: key } : kind === 'region' ? { region: key } : { activityLevel: key };
  const constraint: Record<string, number> = {};
  if (input.limits.maxSets !== undefined) constraint['setsMax'] = input.limits.maxSets;
  if (input.limits.maxReps !== undefined) constraint['repsMax'] = input.limits.maxReps;
  if (input.limits.maxDurationSeconds !== undefined) constraint['durationMax'] = input.limits.maxDurationSeconds;
  return { condition, constraint };
}

async function assertKnownCondition(db: Executor, input: IntensityInput): Promise<void> {
  if (input.appliesTo.kind !== 'chronic_condition') return;
  const known = await readLabels(db, 'chronic_condition');
  if (!known.some((item) => item.itemKey === input.appliesTo.key)) {
    throw new AppError('ERR_INVALID_INPUT', { fields: { 'appliesTo.key': 'invalid' } });
  }
}

function newRuleKey(appliesToKey: string): string {
  const slug = appliesToKey.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40);
  return `intensity_limit.${slug}_${randomBytes(4).toString('hex')}`;
}

/** A new intensity-limit rule: version 1, awaiting approval, used by plans at once as a draft (K-18). */
export async function createRule(db: Db, input: IntensityInput, userId: number, now: Date): Promise<RuleDetail> {
  const ruleKey = newRuleKey(input.appliesTo.key);
  await db.transaction(async (tx) => {
    await assertKnownCondition(tx, input);
    await tx.insert(clinicalRule).values({
      ruleKey,
      type: 'intensity_limit',
      description: input.description,
      ...intensityData(input),
      version: 1,
      // K-16/K-2: never approved at creation, whatever the caller sent
      status: 'draft',
      approvedBy: null,
      approvedAt: null,
      createdBy: userId,
      createdAt: now,
    });
  });
  return (await readRuleDetail(db, ruleKey))!;
}

/** Locks the newest version row so two saves or approvals of one rule run one after the other. */
async function lockNewest(tx: Tx, ruleKey: string): Promise<ClinicalRuleRow> {
  const [newest] = await tx
    .select()
    .from(clinicalRule)
    .where(eq(clinicalRule.ruleKey, ruleKey))
    .orderBy(desc(clinicalRule.version))
    .for('update')
    .limit(1);
  if (!newest) throw new AppError('ERR_NOT_FOUND');
  return newest;
}

async function conflictOf(tx: Tx, current: ClinicalRuleRow): Promise<AppError> {
  const conflict: VersionConflict = {
    currentVersion: current.version,
    savedBy: await readPerson(tx, current.createdBy),
    savedAt: current.createdAt.toISOString(),
  };
  return new AppError('ERR_VERSION_CONFLICT', { conflict });
}

/** An edit: the next version, unapproved, when `baseVersion` is the newest one (K-16); else ERR_VERSION_CONFLICT. */
export async function saveRuleVersion(
  db: Db,
  ruleKey: string,
  edit: RuleEdit,
  baseVersion: number,
  userId: number,
  now: Date,
): Promise<RuleDetail> {
  await db.transaction(async (tx) => {
    const current = await lockNewest(tx, ruleKey);
    // The type never changes (K-18)
    if (edit.type !== current.type) throw new AppError('ERR_INVALID_INPUT', { fields: { type: 'invalid' } });
    if (current.version !== baseVersion) throw await conflictOf(tx, current);

    let data: { condition: unknown; constraint: unknown };
    if (edit.type === 'threshold') {
      data = { condition: {}, constraint: { painThreshold: edit.painThreshold, difficultyThreshold: edit.difficultyThreshold } };
    } else if (edit.type === 'red_flag') {
      // One rule per list item: the symptom cannot change
      if (text(record(current.condition)['symptom']) !== edit.symptom) {
        throw new AppError('ERR_INVALID_INPUT', { fields: { symptom: 'invalid' } });
      }
      data = { condition: current.condition, constraint: {} };
    } else {
      await assertKnownCondition(tx, edit);
      data = intensityData(edit);
    }
    await tx.insert(clinicalRule).values({
      ruleKey,
      type: current.type,
      description: edit.description,
      ...data,
      version: current.version + 1,
      status: 'draft',
      approvedBy: null,
      approvedAt: null,
      createdBy: userId,
      createdAt: now,
    });
  });
  return (await readRuleDetail(db, ruleKey))!;
}

/** "Onayla" (expert only, checked by the router): approves the newest version, which is then the one in force (K-18). */
export async function approveRule(db: Db, ruleKey: string, baseVersion: number, expertId: number, now: Date): Promise<RuleDetail> {
  await db.transaction(async (tx) => {
    const current = await lockNewest(tx, ruleKey);
    if (current.version !== baseVersion) throw await conflictOf(tx, current);
    if (current.status === 'approved') throw new AppError('ERR_INVALID_STATE');
    await tx.update(clinicalRule).set({ status: 'approved', approvedBy: expertId, approvedAt: now }).where(eq(clinicalRule.id, current.id));
  });
  return (await readRuleDetail(db, ruleKey))!;
}
