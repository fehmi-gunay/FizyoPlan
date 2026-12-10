import { z } from 'zod';
import type { FieldReason } from '../../api/client.ts';
import {
  DESCRIPTION_MAX,
  DURATION_MAX,
  EXERCISE_DIFFICULTIES,
  EXERCISE_MEASURES,
  EXERCISE_REGIONS,
  NAME_MAX,
  REPS_MAX,
  SETS_MAX,
  STEPS_MAX,
  VIDEO_URL_MAX,
  type Exercise,
  type ExerciseDifficulty,
  type ExerciseInput,
  type ExerciseMeasure,
  type ExerciseRegion,
  type Range,
} from '../../api/panel-exercises.ts';
import type { CheckboxListValue } from '../../components/CheckboxList.tsx';
import { tr } from '../../strings/tr.ts';

const e = tr.panelExercises.form.errors;

export type RangeName = 'sets' | 'reps' | 'duration';
const RANGE_CAPS: Record<RangeName, number> = { sets: SETS_MAX, reps: REPS_MAX, duration: DURATION_MAX };

// The text boxes hold text until "Kaydet"
export interface RangeDraft {
  min: string;
  max: string;
}

export interface ExerciseDraft {
  name: string;
  region: ExerciseRegion | '';
  difficulty: ExerciseDifficulty | '';
  description: string;
  steps: string;
  videoUrl: string;
  measure: ExerciseMeasure;
  sets: RangeDraft;
  reps: RangeDraft;
  duration: RangeDraft;
  contraindications: CheckboxListValue;
}

// The fields of the error summary, in page order
export const FIELD_NAMES = [
  'name',
  'region',
  'difficulty',
  'description',
  'steps',
  'videoUrl',
  'sets',
  'reps',
  'duration',
  'contraindications',
] as const;
export type FieldName = (typeof FIELD_NAMES)[number];

export function emptyDraft(): ExerciseDraft {
  return {
    name: '',
    region: '',
    difficulty: '',
    description: '',
    steps: '',
    videoUrl: '',
    measure: 'reps',
    sets: { min: '', max: '' },
    reps: { min: '', max: '' },
    duration: { min: '', max: '' },
    contraindications: { items: [], none: false },
  };
}

function rangeDraft(range: Range): RangeDraft {
  return { min: String(range.min), max: String(range.max) };
}

// An edit opens on the current version. An empty list was saved as "Hiçbiri", so that box is ticked.
export function draftFromExercise(exercise: Exercise): ExerciseDraft {
  const keys = exercise.contraindications.map((item) => item.key);
  return {
    name: exercise.name,
    region: exercise.region,
    difficulty: exercise.difficulty,
    description: exercise.description,
    steps: exercise.steps,
    videoUrl: exercise.videoUrl,
    measure: exercise.measure,
    sets: rangeDraft(exercise.sets),
    reps: rangeDraft(exercise.reps),
    duration: rangeDraft(exercise.duration),
    contraindications: { items: keys, none: keys.length === 0 },
  };
}

const WHOLE = /^\d+$/;

// Why a range is wrong, as a message plus the boxes that are wrong (KAPSAM § 6 "Plan sets / reps / duration")
function rangeProblem(draft: RangeDraft, cap: number): { message: string; min: boolean; max: boolean } | null {
  const minText = draft.min.trim();
  const maxText = draft.max.trim();
  if (minText === '' || maxText === '') {
    return { message: e.rangeRequired, min: minText === '', max: maxText === '' };
  }
  const minValid = WHOLE.test(minText) && Number(minText) >= 1;
  const maxValid = WHOLE.test(maxText) && Number(maxText) >= 1;
  if (!minValid || !maxValid) return { message: e.rangeWhole, min: !minValid, max: !maxValid };
  const minValue = Number(minText);
  const maxValue = Number(maxText);
  if (minValue > cap || maxValue > cap) {
    return { message: e.rangeTooBig(cap), min: minValue > cap, max: maxValue > cap };
  }
  if (minValue > maxValue) return { message: e.rangeOrder, min: true, max: true };
  return null;
}

function range(name: RangeName) {
  return z.object({ min: z.string(), max: z.string() }).superRefine((value, ctx) => {
    const problem = rangeProblem(value, RANGE_CAPS[name]);
    if (!problem) return;
    if (problem.min) ctx.addIssue({ code: 'custom', path: ['min'], message: problem.message });
    if (problem.max) ctx.addIssue({ code: 'custom', path: ['max'], message: problem.message });
  });
}

// KAPSAM § 6: name ≤ 100, description ≤ 2000, an https:// video address; caps from docs/api/panel-exercises.md
export const exerciseSchema = z.object({
  name: z.string().trim().min(1, e.nameRequired).max(NAME_MAX, e.nameTooLong),
  region: z.enum(EXERCISE_REGIONS, e.regionRequired),
  difficulty: z.enum(EXERCISE_DIFFICULTIES, e.difficultyRequired),
  description: z.string().trim().min(1, e.descriptionRequired).max(DESCRIPTION_MAX, e.descriptionTooLong),
  steps: z.string().trim().min(1, e.stepsRequired).max(STEPS_MAX, e.stepsTooLong),
  videoUrl: z
    .string()
    .trim()
    .min(1, e.videoRequired)
    .max(VIDEO_URL_MAX, e.videoTooLong)
    .refine((text) => isHttpsUrl(text), e.videoNotHttps),
  measure: z.enum(EXERCISE_MEASURES),
  sets: range('sets'),
  reps: range('reps'),
  duration: range('duration'),
  contraindications: z
    .object({ items: z.array(z.string()), none: z.boolean() })
    .refine((value) => value.none || value.items.length > 0, e.contraindicationsRequired),
});

export function isHttpsUrl(text: string): boolean {
  if (!/^https:\/\/\S+$/i.test(text.trim())) return false;
  try {
    return new URL(text.trim()).hostname !== '';
  } catch {
    return false;
  }
}

function toRange(draft: RangeDraft): Range {
  return { min: Number(draft.min.trim()), max: Number(draft.max.trim()) };
}

// Called with a draft that passed `exerciseSchema`
export function toExerciseInput(draft: ExerciseDraft): ExerciseInput {
  return {
    name: draft.name.trim(),
    region: draft.region as ExerciseRegion,
    difficulty: draft.difficulty as ExerciseDifficulty,
    description: draft.description.trim(),
    steps: draft.steps.trim(),
    videoUrl: draft.videoUrl.trim(),
    measure: draft.measure,
    sets: toRange(draft.sets),
    reps: toRange(draft.reps),
    duration: toRange(draft.duration),
    // "Hiçbiri" is an empty list
    contraindications: draft.contraindications.none ? [] : draft.contraindications.items,
  };
}

// The field of the form a server field path (`sets.max`, `videoUrl`) belongs to
export function fieldOfServerPath(path: string): FieldName | null {
  const top = path.split('.')[0];
  return (FIELD_NAMES as readonly string[]).includes(top) ? (top as FieldName) : null;
}

// The server checks the same limits again (K-2); its answer is shown with the same words as the page's own checks
export function serverFieldMessage(path: string, reason: FieldReason): string {
  const field = fieldOfServerPath(path);
  switch (field) {
    case 'name':
      return reason === 'too_big' ? e.nameTooLong : e.nameRequired;
    case 'region':
      return e.regionRequired;
    case 'difficulty':
      return e.difficultyRequired;
    case 'description':
      return reason === 'too_big' ? e.descriptionTooLong : e.descriptionRequired;
    case 'steps':
      return reason === 'too_big' ? e.stepsTooLong : e.stepsRequired;
    case 'videoUrl':
      return reason === 'required' ? e.videoRequired : reason === 'too_big' ? e.videoTooLong : e.videoNotHttps;
    case 'sets':
    case 'reps':
    case 'duration':
      if (reason === 'required') return e.rangeRequired;
      if (reason === 'too_big') return e.rangeTooBig(RANGE_CAPS[field]);
      return reason === 'invalid' ? e.rangeOrder : e.rangeWhole;
    case 'contraindications':
      return e.contraindicationsRequired;
    default:
      return tr.fieldErrors.unknown;
  }
}
