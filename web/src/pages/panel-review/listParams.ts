import {
  PLAN_REGIONS,
  PLAN_STATUSES,
  REVIEW_FILTERS,
  type PlanListQuery,
  type PlanRegion,
  type PlanSort,
  type PlanStatus,
  type ReviewFilter,
  type SortOrder,
} from '../../api/panel-review.ts';

export const PAGE_SIZE = 20;

// XP-1 opens on "İncelenmedi" (Fehmi, 2026-12-10): an address with no `review` means that, "Tümü" writes `review=all`
export const DEFAULT_REVIEW: ReviewFilter = 'unreviewed';

function pick<T extends string>(allowed: readonly T[], value: string | null): T | null {
  return allowed.find((candidate) => candidate === value) ?? null;
}

// The filters live in the address, so a reload or the back link of XP-2 brings them back. A value the page does not
// know falls back to the default.
export function readListQuery(params: URLSearchParams): PlanListQuery {
  const page = Number(params.get('page'));
  return {
    q: (params.get('q') ?? '').trim().slice(0, 10),
    region: (pick<PlanRegion>(PLAN_REGIONS, params.get('region')) ?? '') as PlanRegion | '',
    status: (pick<PlanStatus>(PLAN_STATUSES, params.get('status')) ?? '') as PlanStatus | '',
    review: pick<ReviewFilter>(REVIEW_FILTERS, params.get('review')) ?? DEFAULT_REVIEW,
    sort: pick<PlanSort>(['createdAt', 'userCode'], params.get('sort')) ?? 'createdAt',
    order: pick<SortOrder>(['asc', 'desc'], params.get('order')) ?? 'desc',
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    pageSize: PAGE_SIZE,
  };
}

// "Filtreleri temizle" shows only while a filter differs from the opening state (sorting is not a filter)
export function hasActiveFilters(query: PlanListQuery): boolean {
  return query.q !== '' || query.region !== '' || query.status !== '' || query.review !== DEFAULT_REVIEW;
}
