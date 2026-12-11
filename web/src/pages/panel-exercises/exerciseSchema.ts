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

// A range the exercise does not use (null) opens empty
function rangeDraft(range: Range | null): RangeDraft {
  return range ? { min: String(range.min), max: String(range.max) } : { min: '', max: '' };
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

const rangeText = z.object({ min: z.string(), max: z.string() });

function checkRange(value: RangeDraft, name: RangeName, ctx: z.RefinementCtx) {
  const problem = rangeProblem(value, RANGE_CAPS[name]);
  if (!problem) return;
  if (problem.min) ctx.addIssue({ code: 'custom', path: [name, 'min'], message: problem.message });
  if (problem.max) ctx.addIssue({ code: 'custom', path: [name, 'max'], message: problem.message });
}

// KAPSAM § 6: name ≤ 100, description ≤ 2000, a /videolar/ video path; caps from docs/api/panel-exercises.md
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
    .refine((text) => isVideoPath(text), e.videoWrongForm),
  measure: z.enum(EXERCISE_MEASURES),
  sets: rangeText,
  // KAPSAM § 6: only the chosen measure's range is checked; the other one stays as typed but is not sent
  reps: rangeText,
  duration: rangeText,
  contraindications: z
    .object({ items: z.array(z.string()), none: z.boolean() })
    .refine((value) => value.none || value.items.length > 0, e.contraindicationsRequired),
}).superRefine((value, ctx) => {
  checkRange(value.sets, 'sets', ctx);
  checkRange(value.measure === 'reps' ? value.reps : value.duration, value.measure === 'reps' ? 'reps' : 'duration', ctx);
});

// Same rule as the server (KAPSAM § 6): a file on our own server, /videolar/<name>.mp4
const VIDEO_PATH_PATTERN = /^\/videolar\/[a-z0-9]+(-[a-z0-9]+)*\.mp4$/;

export function isVideoPath(text: string): boolean {
  return VIDEO_PATH_PATTERN.test(text.trim());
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
    // The range of the measure not chosen is sent as null (KAPSAM § 6)
    reps: draft.measure === 'reps' ? toRange(draft.reps) : null,
    duration: draft.measure === 'duration' ? toRange(draft.duration) : null,
    // "Hiçbiri" is an empty list
    contraindications: draft.contraindications.none ? [] : draft.contraindications.items,
  };
}

// The field of the form a server field path (`sets.max`, `videoUrl`) belongs to
export function fieldOfServerPath(path: string): FieldName | null {
  // A flat name (`repsMin`) belongs to the same range as the dot path (`reps.min`)
  const top = path.split('.')[0].replace(/(Min|Max)$/, '');
  return (FIELD_NAMES as readonly string[]).includes(top) ? (top as FieldName) : null;
}

// The form path of a server path: `repsMin` becomes `reps.min`
export function formPathOfServerPath(path: string): string {
  const flat = /^(sets|reps|duration)(Min|Max)$/.exec(path);
  return flat ? `${flat[1]}.${flat[2].toLowerCase()}` : path;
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
      return reason === 'required' ? e.videoRequired : reason === 'too_big' ? e.videoTooLong : e.videoWrongForm;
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
