import { api, isApiError } from './client.ts';

// Contract: docs/api/panel-exercises.md (server İP-15a). Specialist content (names, texts, condition labels) comes
// from the database and is shown as given (CLAUDE.md "Decisions").
export type ExerciseRegion = 'lower_back' | 'neck' | 'shoulder' | 'knee';
export type ExerciseDifficulty = 'easy' | 'medium' | 'hard';
export type ExerciseMeasure = 'reps' | 'duration';
export type ApprovalFilter = 'all' | 'pending' | 'approved';
export type ListSort = 'name' | 'updatedAt';
export type ListOrder = 'asc' | 'desc';

// The order of the API contract (filters and the form list them in it)
export const EXERCISE_REGIONS: readonly ExerciseRegion[] = ['lower_back', 'neck', 'shoulder', 'knee'];
export const EXERCISE_DIFFICULTIES: readonly ExerciseDifficulty[] = ['easy', 'medium', 'hard'];
export const EXERCISE_MEASURES: readonly ExerciseMeasure[] = ['reps', 'duration'];

// KAPSAM § 6 (name, description) and the caps of docs/api/panel-exercises.md "Open points"
export const NAME_MAX = 100;
export const DESCRIPTION_MAX = 2000;
export const STEPS_MAX = 10000;
export const VIDEO_URL_MAX = 500;
export const SETS_MAX = 999;
export const REPS_MAX = 999;
export const DURATION_MAX = 3600;

export interface ExerciseListQuery {
  q: string;
  region: ExerciseRegion | '';
  difficulty: ExerciseDifficulty | '';
  approval: ApprovalFilter;
  sort: ListSort;
  order: ListOrder;
  page: number;
  pageSize: number;
}

export interface ExerciseListItem {
  id: number;
  name: string;
  region: ExerciseRegion;
  difficulty: ExerciseDifficulty;
  approved: boolean;
  version: number;
  updatedAt: string;
}

export interface ExerciseList {
  items: ExerciseListItem[];
  page: number;
  pageSize: number;
  total: number;
  // Counts the whole library, not the filtered rows
  summary: { total: number; pending: number };
}

export interface Range {
  min: number;
  max: number;
}

export interface Person {
  displayName: string;
}

export interface ListOption {
  key: string;
  label: string;
}

export interface ExerciseApproval {
  approved: boolean;
  approvalRemoved: boolean;
  approvedBy: Person | null;
  approvedAt: string | null;
}

export interface Exercise {
  id: number;
  // The version shown / the highest version
  version: number;
  currentVersion: number;
  name: string;
  region: ExerciseRegion;
  difficulty: ExerciseDifficulty;
  description: string;
  // One step per line
  steps: string;
  videoUrl: string;
  measure: ExerciseMeasure;
  sets: Range;
  // Null for the measure the exercise does not use (KAPSAM § 6): reps is null iff measure = duration, and the reverse
  reps: Range | null;
  duration: Range | null;
  contraindications: ListOption[];
  approval: ExerciseApproval;
  lastApproved: { version: number; approvedBy: Person | null; approvedAt: string | null } | null;
  // Null for a seeded sample exercise
  savedBy: Person | null;
  savedAt: string;
  activePlans: { version: number; count: number }[];
}

// Body of POST and PUT; `baseVersion` only on PUT
export interface ExerciseInput {
  name: string;
  region: ExerciseRegion;
  difficulty: ExerciseDifficulty;
  description: string;
  steps: string;
  videoUrl: string;
  measure: ExerciseMeasure;
  sets: Range;
  reps: Range | null;
  duration: Range | null;
  contraindications: string[];
}

// What the 409 `ERR_VERSION_CONFLICT` answer says: who saved which version and when
export interface VersionConflict {
  currentVersion: number;
  savedBy: Person | null;
  savedAt: string;
}

export const exerciseQueryKeys = {
  all: ['panel-exercises'] as const,
  lists: ['panel-exercises', 'list'] as const,
  list: (query: ExerciseListQuery) => ['panel-exercises', 'list', query] as const,
  options: ['panel-exercises', 'options'] as const,
  detail: (id: number, version?: number) => ['panel-exercises', 'detail', id, version ?? 'current'] as const,
  // What the form edits: read fresh every time the form opens (the page sets `gcTime: 0`)
  edit: (id: number) => ['panel-exercises', 'detail', id, 'edit'] as const,
  details: (id: number) => ['panel-exercises', 'detail', id] as const,
};

export function fetchExerciseList(query: ExerciseListQuery, signal?: AbortSignal): Promise<ExerciseList> {
  const params = new URLSearchParams();
  if (query.q !== '') params.set('q', query.q);
  if (query.region !== '') params.set('region', query.region);
  if (query.difficulty !== '') params.set('difficulty', query.difficulty);
  if (query.approval !== 'all') params.set('approval', query.approval);
  params.set('sort', query.sort);
  params.set('order', query.order);
  params.set('page', String(query.page));
  params.set('pageSize', String(query.pageSize));
  return api.get<ExerciseList>(`/panel/exercises?${params.toString()}`, signal);
}

export async function fetchContraindicationOptions(signal?: AbortSignal): Promise<ListOption[]> {
  const answer = await api.get<{ contraindications: ListOption[] }>('/panel/exercises/options', signal);
  return answer.contraindications;
}

export function fetchExercise(id: number, version?: number, signal?: AbortSignal): Promise<Exercise> {
  const query = version === undefined ? '' : `?version=${version}`;
  return api.get<Exercise>(`/panel/exercises/${id}${query}`, signal);
}

export function createExercise(input: ExerciseInput): Promise<Exercise> {
  return api.post<Exercise>('/panel/exercises', input);
}

export function updateExercise(id: number, input: ExerciseInput, baseVersion: number): Promise<Exercise> {
  return api.put<Exercise>(`/panel/exercises/${id}`, { ...input, baseVersion });
}

export function approveExercise(id: number, baseVersion: number): Promise<Exercise> {
  return api.post<Exercise>(`/panel/exercises/${id}/approve`, { baseVersion });
}

export function removeExerciseApproval(id: number): Promise<Exercise> {
  return api.post<Exercise>(`/panel/exercises/${id}/remove-approval`);
}

export function isVersionConflict(error: unknown): boolean {
  return isApiError(error) && error.code === 'ERR_VERSION_CONFLICT';
}

// The shared client keeps only `code` and `fields` of an error answer, not the `conflict` object of the 409. The
// same facts are on the current version (highest version, who saved it, when), so they are read from there.
export async function fetchVersionConflict(id: number, signal?: AbortSignal): Promise<VersionConflict> {
  const current = await fetchExercise(id, undefined, signal);
  return { currentVersion: current.currentVersion, savedBy: current.savedBy, savedAt: current.savedAt };
}
