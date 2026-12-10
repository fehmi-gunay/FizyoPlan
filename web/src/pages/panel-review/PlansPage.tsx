import { useEffect } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import type { SortDescriptor } from 'react-aria-components';
import {
  fetchPlans,
  panelReviewQueryKeys,
  PLAN_REGIONS,
  PLAN_STATUSES,
  type PlanListItem,
  type PlanRegion,
  type PlanSort,
  type PlanStatus,
  type ReviewFilter,
} from '../../api/panel-review.ts';
import { Button } from '../../components/Button.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import {
  DataTable,
  TableCaption,
  TableMutedText,
  TableNameLink,
  type DataTableColumn,
} from '../../components/panel/DataTable.tsx';
import { FilterBar, FilterChips, FilterSearch, type ChipOption } from '../../components/panel/FilterBar.tsx';
import { Pagination } from '../../components/panel/Pagination.tsx';
import { SelectField } from '../../components/panel/SelectField.tsx';
import { paths } from '../../routes.ts';
import { panelReviewStrings } from '../../strings/panel-review.ts';
import { tr } from '../../strings/tr.ts';
import { formatDay, formatRegions } from './format.ts';
import { DEFAULT_REVIEW, hasActiveFilters, readListQuery } from './listParams.ts';
import styles from './PlansPage.module.css';
import { DecisionBadge, PlanStatusBadge } from './StatusBadge.tsx';

const t = panelReviewStrings.panelReview.plans;
const ALL = 'all';

// Address of one plan's review page; the filters ride along so "Planlar" brings them back (ekranlar.md § 21.1)
function reviewHref(planId: number, search: string): string {
  const base = paths.panel.planReview.replace(':planId', String(planId));
  return search === '' ? base : `${base}?geri=${encodeURIComponent(search)}`;
}

function ProgressCell({ item }: { item: PlanListItem }) {
  if (!item.progress) return <TableMutedText>{t.notStarted}</TableMutedText>;
  const { done, total, percent } = item.progress;
  return (
    <>
      <span aria-hidden="true">{t.progressShort(percent)}</span>
      <span className="visually-hidden">{t.progressSpoken(done, total, percent)}</span>
    </>
  );
}

function DecisionCell({ item }: { item: PlanListItem }) {
  if (!item.latestDecision) return <TableMutedText>{t.notReviewed}</TableMutedText>;
  return <DecisionBadge decision={item.latestDecision.decision} />;
}

// XP-1 "Planlar" (ekranlar.md § 20): every user's plans by user code only (K-19), opening on "İncelenmedi".
export function PlansPage() {
  const [params, setParams] = useSearchParams();
  const query = readListQuery(params);
  const search = params.toString() === '' ? '' : `?${params.toString()}`;

  const plans = useQuery({
    queryKey: panelReviewQueryKeys.list(query),
    queryFn: ({ signal }) => fetchPlans(query, signal),
    // The header numbers and the chip counts stay while a new filter loads
    placeholderData: keepPreviousData,
  });
  const data = plans.data;
  const loading = plans.isPending || plans.isPlaceholderData;

  // Changes the address: other keys of the address (also the dev flags of the mocks) are kept. A new filter or sort
  // goes back to page 1.
  function update(changes: Record<string, string | null>, options?: { keepPage?: boolean; replace?: boolean }) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    if (!options?.keepPage) next.delete('page');
    setParams(next, { replace: options?.replace ?? false });
  }

  // A page number beyond the last page (an old or typed address) goes back to page 1
  const beyondLastPage = data !== undefined && !plans.isPlaceholderData && data.total > 0 && data.items.length === 0;
  useEffect(() => {
    if (!beyondLastPage) return;
    const next = new URLSearchParams(params);
    next.delete('page');
    setParams(next, { replace: true });
  }, [beyondLastPage, params, setParams]);

  function clearFilters() {
    update({ q: null, region: null, status: null, review: null });
  }

  const columns: DataTableColumn<PlanListItem>[] = [
    {
      id: 'userCode',
      header: t.columns.user,
      sortable: true,
      rowHeader: true,
      render: (item) => (
        <span className={styles.code}>
          <TableNameLink href={reviewHref(item.planId, search)}>{item.userCode}</TableNameLink>
        </span>
      ),
    },
    { id: 'regions', header: t.columns.regions, render: (item) => formatRegions(item.regions) },
    { id: 'status', header: t.columns.status, render: (item) => <PlanStatusBadge status={item.status} /> },
    { id: 'createdAt', header: t.columns.createdAt, sortable: true, render: (item) => formatDay(item.createdAt.slice(0, 10)) },
    { id: 'progress', header: t.columns.progress, align: 'end', render: (item) => <ProgressCell item={item} /> },
    { id: 'decision', header: t.columns.decision, render: (item) => <DecisionCell item={item} /> },
  ];

  const sortDescriptor: SortDescriptor = {
    column: query.sort,
    direction: query.order === 'asc' ? 'ascending' : 'descending',
  };

  function onSortChange(descriptor: SortDescriptor) {
    update({
      sort: String(descriptor.column) as PlanSort,
      order: descriptor.direction === 'ascending' ? 'asc' : 'desc',
    });
  }

  const summary = data?.summary;
  const chips: ChipOption[] = [
    { id: 'unreviewed', label: t.reviewChips.unreviewed, count: summary?.unreviewed },
    { id: 'not_suitable', label: t.reviewChips.not_suitable, count: summary?.notSuitable },
    { id: 'suitable', label: t.reviewChips.suitable },
    { id: ALL, label: t.reviewChips.all },
  ];
  const regionOptions = [
    { value: ALL, label: t.all },
    ...PLAN_REGIONS.map((region) => ({ value: region, label: panelReviewStrings.panelReview.regions[region] })),
  ];
  const statusOptions = [
    { value: ALL, label: t.all },
    ...PLAN_STATUSES.map((status) => ({ value: status, label: t.statusOptions[status] })),
  ];

  // XP-1d: no plan exists yet (only known once an answer arrived and it is not a stale one)
  const noPlansAtAll = data !== undefined && !plans.isPlaceholderData && data.summary.total === 0;

  function renderBody() {
    if (plans.isError && !plans.isPlaceholderData) {
      // XP-1g: the header and the filter bar stay, the table place shows the error box
      return <ErrorState error={plans.error} onRetry={() => void plans.refetch()} />;
    }
    if (loading || !data) {
      // XP-1f
      return <DataTable caption={t.caption(query.sort, query.order)} columns={columns} rows={[]} getRowKey={() => ''} renderCard={() => null} loading />;
    }
    if (data.items.length === 0) {
      const reviewedOnly = query.review === DEFAULT_REVIEW && query.q === '' && query.region === '' && query.status === '';
      if (reviewedOnly && data.summary.unreviewed === 0) {
        // XP-1e
        return (
          <EmptyState
            icon="task_alt"
            title={t.allReviewed.title}
            text={t.allReviewed.text}
            action={
              <Button variant="outline" onPress={() => update({ review: ALL })}>
                {t.allReviewed.action}
              </Button>
            }
          />
        );
      }
      // XP-1c
      return (
        <EmptyState
          icon="search_off"
          title={t.noResult.title}
          text={t.noResult.text}
          action={
            <Button variant="outline" onPress={clearFilters}>
              {tr.panelCommon.filters.clear}
            </Button>
          }
        />
      );
    }
    const from = (data.page - 1) * data.pageSize + 1;
    const pageCount = Math.max(1, Math.ceil(data.total / data.pageSize));
    return (
      <>
        <DataTable
          caption={t.caption(query.sort, query.order)}
          columns={columns}
          rows={data.items}
          getRowKey={(item) => String(item.planId)}
          sortDescriptor={sortDescriptor}
          onSortChange={onSortChange}
          renderCard={(item) => (
            <>
              <TableNameLink href={reviewHref(item.planId, search)}>{item.userCode}</TableNameLink>
              <TableCaption>
                {[
                  formatRegions(item.regions),
                  formatDay(item.createdAt.slice(0, 10)),
                  item.progress ? t.cardProgress(item.progress.done, item.progress.total, item.progress.percent) : t.notStarted,
                ].join(' · ')}
              </TableCaption>
              <span className={styles.cardBadges}>
                <PlanStatusBadge status={item.status} />
                {item.latestDecision ? <DecisionBadge decision={item.latestDecision.decision} /> : <TableMutedText>{t.notReviewed}</TableMutedText>}
              </span>
            </>
          )}
        />
        <Pagination
          summary={t.summary(from, from + data.items.length - 1, data.total)}
          page={data.page}
          pageCount={pageCount}
          onPageChange={(page) => update({ page: String(page) }, { keepPage: true })}
        />
      </>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title={t.title}
        description={summary && summary.total > 0 ? t.description(summary.total, summary.unreviewed) : undefined}
      />
      {noPlansAtAll ? (
        // XP-1d: first setup, no filter bar
        <EmptyState icon="assignment" title={t.none.title} text={t.none.text} />
      ) : (
        <>
          <FilterBar
            hasActiveFilters={hasActiveFilters(query)}
            onClear={clearFilters}
            resultAnnouncement={data && !loading ? t.announcement(data.total) : undefined}
          >
            <FilterSearch label={t.searchLabel} value={query.q} onChange={(value) => update({ q: value === '' ? null : value }, { replace: true })} />
            <SelectField
              variant="filter"
              label={t.regionFilter}
              value={query.region === '' ? ALL : query.region}
              options={regionOptions}
              onChange={(value) => update({ region: value === ALL ? null : (value as PlanRegion) })}
            />
            <SelectField
              variant="filter"
              label={t.statusFilter}
              value={query.status === '' ? ALL : query.status}
              options={statusOptions}
              onChange={(value) => update({ status: value === ALL ? null : (value as PlanStatus) })}
            />
            <FilterChips
              label={t.reviewGroup}
              options={chips}
              value={query.review}
              onChange={(id) => update({ review: id === DEFAULT_REVIEW ? null : (id as ReviewFilter) })}
            />
          </FilterBar>
          {renderBody()}
        </>
      )}
    </div>
  );
}
