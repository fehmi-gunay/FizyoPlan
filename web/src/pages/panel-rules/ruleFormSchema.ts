import { z } from 'zod';
import type { FieldReason } from '../../api/client.ts';
import type { AppliesToKind, Rule, RuleSaveInput, RuleType } from '../../api/panel-rules.ts';
import { tr } from '../../strings/tr.ts';

const e = tr.panelRules.form.errors;

// KAPSAM § 6: description ≤ 500, thresholds 0-10, at least one limit, each a positive whole number.
// The upper caps of the limits are docs/api/panel-rules.md's (sets, reps ≤ 999, seconds ≤ 3600).
export const DESCRIPTION_MAX = 500;
export const LIMIT_MAX = { maxSets: 999, maxReps: 999, maxDuration: 3600 } as const;

// Everything a person types is text: it is checked here and turned into numbers on save
export interface RuleFormValues {
  type: '' | RuleType;
  description: string;
  painThreshold: string;
  difficultyThreshold: string;
  appliesKind: '' | AppliesToKind;
  appliesKey: string;
  maxSets: string;
  maxReps: string;
  maxDuration: string;
  // Never typed: carries the "no limit written" error of the limits group
  limits: string;
}

export type RuleFieldName = keyof RuleFormValues;

// The order the error summary lists fields in
export const FIELD_ORDER: readonly RuleFieldName[] = [
  'type',
  'description',
  'painThreshold',
  'difficultyThreshold',
  'appliesKind',
  'appliesKey',
  'limits',
  'maxSets',
  'maxReps',
  'maxDuration',
];

export const emptyValues: RuleFormValues = {
  type: '',
  description: '',
  painThreshold: '',
  difficultyThreshold: '',
  appliesKind: '',
  appliesKey: '',
  maxSets: '',
  maxReps: '',
  maxDuration: '',
  limits: '',
};

function textOf(value: number | null): string {
  return value === null ? '' : String(value);
}

export function valuesFromRule(rule: Rule): RuleFormValues {
  const base = { ...emptyValues, type: rule.type, description: rule.description };
  if (rule.type === 'threshold') {
    return {
      ...base,
      painThreshold: String(rule.values.painThreshold),
      difficultyThreshold: String(rule.values.difficultyThreshold),
    };
  }
  if (rule.type === 'intensity_limit') {
    const { appliesTo, limits } = rule.values;
    return {
      ...base,
      appliesKind: appliesTo.kind,
      appliesKey: appliesTo.key,
      maxSets: textOf(limits.maxSets),
      maxReps: textOf(limits.maxReps),
      maxDuration: textOf(limits.maxDurationSeconds),
    };
  }
  return base;
}

const WHOLE_NUMBER = /^\d+$/;

function wholeNumber(text: string): number | null {
  const trimmed = text.trim();
  return WHOLE_NUMBER.test(trimmed) ? Number(trimmed) : null;
}

export const ruleFormSchema = z
  .object({
    type: z.enum(['', 'red_flag', 'threshold', 'intensity_limit']),
    description: z.string(),
    painThreshold: z.string(),
    difficultyThreshold: z.string(),
    appliesKind: z.enum(['', 'chronic_condition', 'region', 'activity_level']),
    appliesKey: z.string(),
    maxSets: z.string(),
    maxReps: z.string(),
    maxDuration: z.string(),
    limits: z.string(),
  })
  .superRefine((values, ctx) => {
    const fail = (path: RuleFieldName, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });

    if (values.type === '') fail('type', e.type);

    const description = values.description.trim();
    if (description === '') fail('description', e.descriptionRequired);
    else if (description.length > DESCRIPTION_MAX) fail('description', e.descriptionTooLong);

    if (values.type === 'threshold') {
      for (const name of ['painThreshold', 'difficultyThreshold'] as const) {
        const text = values[name].trim();
        if (text === '') fail(name, e.thresholdRequired);
        else {
          const number = wholeNumber(text);
          if (number === null || number > 10) fail(name, e.thresholdRange);
        }
      }
    }

    if (values.type === 'intensity_limit') {
      if (values.appliesKind === '') fail('appliesKind', e.appliesTo);
      else if (values.appliesKey === '') fail('appliesKey', e.appliesTo);

      let written = 0;
      for (const [name, max] of [
        ['maxSets', LIMIT_MAX.maxSets],
        ['maxReps', LIMIT_MAX.maxReps],
        ['maxDuration', LIMIT_MAX.maxDuration],
      ] as const) {
        const text = values[name].trim();
        if (text === '') continue;
        written += 1;
        const number = wholeNumber(text);
        if (number === null || number < 1) fail(name, e.limitInvalid);
        // DECISION: the API caps limits (docs/api/panel-rules.md) and KAPSAM § 6 has no cap — chose a message that
        // names the cap over the "0'dan büyük" text because that text would be wrong for a too-big number
        else if (number > max) fail(name, e.limitTooBig(max));
      }
      if (written === 0) fail('limits', e.limitsNone);
    }
  });

// What the API accepts, from checked values. `symptom` is the stored one (fixed after creation).
export function toSaveInput(values: RuleFormValues, symptomKey: string | null): RuleSaveInput {
  const description = values.description.trim();
  if (values.type === 'threshold') {
    return {
      type: 'threshold',
      description,
      painThreshold: Number(values.painThreshold.trim()),
      difficultyThreshold: Number(values.difficultyThreshold.trim()),
    };
  }
  if (values.type === 'red_flag') return { type: 'red_flag', description, symptom: symptomKey ?? '' };
  const limits: { maxSets?: number; maxReps?: number; maxDurationSeconds?: number } = {};
  if (values.maxSets.trim() !== '') limits.maxSets = Number(values.maxSets.trim());
  if (values.maxReps.trim() !== '') limits.maxReps = Number(values.maxReps.trim());
  if (values.maxDuration.trim() !== '') limits.maxDurationSeconds = Number(values.maxDuration.trim());
  return {
    type: 'intensity_limit',
    description,
    appliesTo: { kind: values.appliesKind as AppliesToKind, key: values.appliesKey },
    limits,
  };
}

// A server field path (`appliesTo.key`, `limits.maxSets`) → the form field that shows it
export function fieldOfServerPath(path: string): RuleFieldName | null {
  switch (path) {
    case 'type':
    case 'description':
      return path;
    case 'painThreshold':
    case 'difficultyThreshold':
      return path;
    case 'appliesTo':
    case 'appliesTo.kind':
      return 'appliesKind';
    case 'appliesTo.key':
      return 'appliesKey';
    case 'limits':
      return 'limits';
    case 'limits.maxSets':
      return 'maxSets';
    case 'limits.maxReps':
      return 'maxReps';
    case 'limits.maxDurationSeconds':
      return 'maxDuration';
    default:
      return null;
  }
}

// The message of a field error that came from the server (the checks above should have caught it first)
export function serverFieldMessage(field: RuleFieldName, reason: FieldReason): string {
  switch (field) {
    case 'type':
      return e.type;
    case 'description':
      return reason === 'too_big' ? e.descriptionTooLong : e.descriptionRequired;
    case 'painThreshold':
    case 'difficultyThreshold':
      return reason === 'required' ? e.thresholdRequired : e.thresholdRange;
    case 'appliesKind':
    case 'appliesKey':
      return e.appliesTo;
    case 'limits':
      return e.limitsNone;
    case 'maxSets':
    case 'maxReps':
    case 'maxDuration':
      return reason === 'too_big' ? e.limitTooBig(LIMIT_MAX[field]) : e.limitInvalid;
    default:
      return tr.fieldErrors.invalid;
  }
}
