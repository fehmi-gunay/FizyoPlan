import { z } from 'zod';
import type { FieldErrors } from '../../api/client.ts';
import { ACTIVITY_LEVELS, PAIN_REGIONS, type CurrentSurvey, type Survey, type SurveyInput } from '../../api/survey.ts';
import { tr } from '../../strings/tr.ts';

const e = tr.survey.errors;

// KAPSAM § 6: height 100–250 whole cm, weight 30–300 kg with at most one decimal (Fehmi 2026-12-07). The weight
// may be typed with a comma or a dot.
const WHOLE_NUMBER = /^\d+$/;
const DECIMAL_NUMBER = /^\d+[.,]\d+$/;

function height() {
  return z
    .string()
    .trim()
    .min(1, e.heightRequired)
    .superRefine((text, ctx) => {
      if (DECIMAL_NUMBER.test(text)) {
        ctx.addIssue({ code: 'custom', message: e.heightWhole });
        return;
      }
      const value = WHOLE_NUMBER.test(text) ? Number(text) : NaN;
      if (!(value >= 100 && value <= 250)) ctx.addIssue({ code: 'custom', message: e.heightRange });
    });
}

function weight() {
  return z
    .string()
    .trim()
    .min(1, e.weightRequired)
    .superRefine((text, ctx) => {
      if (!WHOLE_NUMBER.test(text) && !DECIMAL_NUMBER.test(text)) {
        ctx.addIssue({ code: 'custom', message: e.weightRange });
        return;
      }
      const decimals = text.split(/[.,]/)[1] ?? '';
      if (decimals.length > 1) {
        ctx.addIssue({ code: 'custom', message: e.weightDecimals });
        return;
      }
      const value = Number(text.replace(',', '.'));
      if (!(value >= 30 && value <= 300)) ctx.addIssue({ code: 'custom', message: e.weightRange });
    });
}

const choiceList = z
  .object({ items: z.array(z.string()), none: z.boolean() })
  .refine((value) => value.none || value.items.length > 0, e.listRequired);

const yesNo = z.enum(['yes', 'no'], e.yesNoRequired);

// The answers as the page holds them until "Kaydet" (ekranlar.md § 5.1). "" = not answered yet.
export const surveySchema = z.object({
  heightCm: height(),
  weightKg: weight(),
  activityLevel: z.enum(ACTIVITY_LEVELS, e.activityRequired),
  painRegions: z.array(z.enum(PAIN_REGIONS)).min(1, e.regionRequired),
  chronicConditions: choiceList,
  redFlags: choiceList,
  recentSurgery: yesNo,
  traumaHistory: yesNo,
});

export type SurveyValues = z.input<typeof surveySchema>;
export type SurveyFieldName = keyof SurveyValues;

// Form values before an answer exists: the enums hold "" until chosen
export type SurveyDraft = Omit<SurveyValues, 'activityLevel' | 'recentSurgery' | 'traumaHistory'> & {
  activityLevel: SurveyValues['activityLevel'] | '';
  recentSurgery: SurveyValues['recentSurgery'] | '';
  traumaHistory: SurveyValues['traumaHistory'] | '';
};

export const EMPTY_DRAFT: SurveyDraft = {
  heightCm: '',
  weightKg: '',
  activityLevel: '',
  painRegions: [],
  chronicConditions: { items: [], none: false },
  redFlags: { items: [], none: false },
  recentSurgery: '',
  traumaHistory: '',
};

// The six steps and the fields each one checks and owns (ekranlar.md § 5.1)
export const STEP_FIELDS: readonly (readonly SurveyFieldName[])[] = [
  ['heightCm', 'weightKg'],
  ['activityLevel'],
  ['painRegions'],
  ['chronicConditions'],
  ['redFlags', 'recentSurgery', 'traumaHistory'],
  [],
];

export const SUMMARY_STEP = 6;

export function stepOfField(field: SurveyFieldName): number {
  return STEP_FIELDS.findIndex((fields) => fields.includes(field)) + 1;
}

// Answers of the current survey as form values. A chosen item the expert list no longer has is dropped: the user
// must look at the list again (safe side: nothing is carried over that cannot be shown).
export function draftFromSurvey(survey: Survey, knownChronic: readonly string[], knownRedFlags: readonly string[]): SurveyDraft {
  const chronic = survey.chronicConditions.filter((item) => knownChronic.includes(item));
  const redFlags = survey.redFlags.filter((item) => knownRedFlags.includes(item));
  return {
    heightCm: String(survey.heightCm),
    weightKg: String(survey.weightKg),
    activityLevel: survey.activityLevel,
    painRegions: survey.painRegions,
    chronicConditions: { items: chronic, none: survey.chronicConditions.length === 0 },
    redFlags: { items: redFlags, none: survey.redFlags.length === 0 },
    recentSurgery: survey.recentSurgery ? 'yes' : 'no',
    traumaHistory: survey.traumaHistory ? 'yes' : 'no',
  };
}

export function draftFromCurrent(
  current: CurrentSurvey,
  knownChronic: readonly string[],
  knownRedFlags: readonly string[],
): SurveyDraft {
  return current.survey ? draftFromSurvey(current.survey, knownChronic, knownRedFlags) : EMPTY_DRAFT;
}

// Validated values → the request body. "Hiçbiri" is an empty array.
export function toSurveyInput(values: z.output<typeof surveySchema>): SurveyInput {
  return {
    heightCm: Number(values.heightCm.trim()),
    weightKg: Number(values.weightKg.trim().replace(',', '.')),
    activityLevel: values.activityLevel,
    painRegions: PAIN_REGIONS.filter((region) => values.painRegions.includes(region)),
    chronicConditions: values.chronicConditions.none ? [] : values.chronicConditions.items,
    redFlags: values.redFlags.none ? [] : values.redFlags.items,
    recentSurgery: values.recentSurgery === 'yes',
    traumaHistory: values.traumaHistory === 'yes',
  };
}

const FIELD_NAMES: readonly string[] = Object.keys(surveySchema.shape);

// A server field path ("painRegions.0") → the form field it belongs to; null = a field this page does not have
export function fieldOfServerPath(path: string): SurveyFieldName | null {
  const head = path.split('.')[0] ?? '';
  return FIELD_NAMES.includes(head) ? (head as SurveyFieldName) : null;
}

// A server field error → the same text the client check shows
export function serverFieldMessage(field: SurveyFieldName, reason: FieldErrors[string]): string {
  switch (field) {
    case 'heightCm':
      return reason === 'required' ? e.heightRequired : e.heightRange;
    case 'weightKg':
      return reason === 'required' ? e.weightRequired : e.weightRange;
    case 'activityLevel':
      return e.activityRequired;
    case 'painRegions':
      return e.regionRequired;
    case 'chronicConditions':
    case 'redFlags':
      return e.listRequired;
    case 'recentSurgery':
    case 'traumaHistory':
      return e.yesNoRequired;
  }
}
