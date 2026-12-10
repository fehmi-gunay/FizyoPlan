import {
  EXERCISE_DIFFICULTIES,
  EXERCISE_REGIONS,
  type ApprovalFilter,
  type ExerciseListQuery,
  type ListOrder,
  type ListSort,
} from '../../api/panel-exercises.ts';

export const PAGE_SIZE = 20;

const APPROVALS: readonly ApprovalFilter[] = ['all', 'pending', 'approved'];
const SORTS: readonly ListSort[] = ['name', 'updatedAt'];
const ORDERS: readonly ListOrder[] = ['asc', 'desc'];

function oneOf<T extends string>(allowed: readonly T[], value: string | null, fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

// The list's state is its address (ekranlar.md § 14.1): a value the address carries wrongly falls back to the default
export function readListQuery(params: URLSearchParams): ExerciseListQuery {
  const page = Number(params.get('page'));
  return {
    q: (params.get('q') ?? '').slice(0, 100),
    region: oneOf(EXERCISE_REGIONS, params.get('region'), ''),
    difficulty: oneOf(EXERCISE_DIFFICULTIES, params.get('difficulty'), ''),
    approval: oneOf(APPROVALS, params.get('approval'), 'all'),
    sort: oneOf(SORTS, params.get('sort'), 'name'),
    order: oneOf(ORDERS, params.get('order'), 'asc'),
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    pageSize: PAGE_SIZE,
  };
}

// Only what differs from the default goes into the address
export function writeListQuery(query: ExerciseListQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q !== '') params.set('q', query.q);
  if (query.region !== '') params.set('region', query.region);
  if (query.difficulty !== '') params.set('difficulty', query.difficulty);
  if (query.approval !== 'all') params.set('approval', query.approval);
  if (query.sort !== 'name') params.set('sort', query.sort);
  if (query.order !== 'asc') params.set('order', query.order);
  if (query.page > 1) params.set('page', String(query.page));
  return params;
}

export function hasActiveFilters(query: ExerciseListQuery): boolean {
  return query.q !== '' || query.region !== '' || query.difficulty !== '' || query.approval !== 'all';
}
