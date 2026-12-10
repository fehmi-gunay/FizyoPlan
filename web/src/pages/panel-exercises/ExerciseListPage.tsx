import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import type { SortDescriptor } from 'react-aria-components';
import {
  EXERCISE_DIFFICULTIES,
  EXERCISE_REGIONS,
  exerciseQueryKeys,
  fetchExerciseList,
  type ExerciseListItem,
  type ExerciseListQuery,
} from '../../api/panel-exercises.ts';
import { Badge } from '../../components/Badge.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import {
  DataTable,
  TableCaption,
  TableNameLink,
  type DataTableColumn,
} from '../../components/panel/DataTable.tsx';
import { FilterBar, FilterChips, FilterSearch } from '../../components/panel/FilterBar.tsx';
import { Pagination } from '../../components/panel/Pagination.tsx';
import { SelectField } from '../../components/panel/SelectField.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { detailAddress } from './addresses.ts';
import { formatDate } from './format.ts';
import { hasActiveFilters, readListQuery, writeListQuery } from './listQuery.ts';
import { rememberListSearch } from './listMemory.ts';
import styles from './ExerciseListPage.module.css';

const t = tr.panelExercises;
const l = t.list;

const regionOptions = [
  { value: '', label: l.all },
  ...EXERCISE_REGIONS.map((region) => ({ value: region, label: t.regions[region] })),
];
const difficultyOptions = [
  { value: '', label: l.all },
  ...EXERCISE_DIFFICULTIES.map((difficulty) => ({ value: difficulty, label: t.difficulties[difficulty] })),
];

// XP-3 "Egzersizler" (ekranlar.md § 14). The list's state (search, filters, sort, page) lives in the address.
export function ExerciseListPage() {
  const [params, setParams] = useSearchParams();
  const { search } = useLocation();
  const query = readListQuery(params);

  const result = useQuery({
    queryKey: exerciseQueryKeys.list(query),
    queryFn: ({ signal }) => fetchExerciseList(query, signal),
    placeholderData: keepPreviousData,
  });

  // Detail and form pages link back here with the same filters
  useEffect(() => rememberListSearch(search), [search]);

  function change(next: Partial<ExerciseListQuery>, keepPage = false) {
    setParams(writeListQuery({ ...query, ...next, page: keepPage ? (next.page ?? query.page) : 1 }));
  }

  // Search and filters go; the sort stays
  function clearFilters() {
    change({ q: '', region: '', difficulty: '', approval: 'all' });
  }

  const data = result.data;
  const libraryEmpty = data !== undefined && data.summary.total === 0;
  const filtered = hasActiveFilters(query);

  const columns: DataTableColumn<ExerciseListItem>[] = [
    {
      id: 'name',
      header: l.columns.name,
      sortable: true,
      rowHeader: true,
      render: (row) => <TableNameLink href={detailAddress(row.id)}>{row.name}</TableNameLink>,
    },
    { id: 'region', header: l.columns.region, render: (row) => t.regions[row.region] },
    { id: 'difficulty', header: l.columns.difficulty, render: (row) => t.difficulties[row.difficulty] },
    {
      id: 'approval',
      header: l.columns.approval,
      render: (row) => <Badge variant={row.approved ? 'verified' : 'expertPending'} />,
    },
    { id: 'version', header: l.columns.version, align: 'end', render: (row) => String(row.version) },
    {
      id: 'updatedAt',
      header: l.columns.updatedAt,
      sortable: true,
      render: (row) => formatDate(row.updatedAt),
    },
  ];

  const sortDescriptor: SortDescriptor = {
    column: query.sort,
    direction: query.order === 'asc' ? 'ascending' : 'descending',
  };

  function renderBody() {
    if (result.isError) return <ErrorState error={result.error} onRetry={() => void result.refetch()} />;
    if (!data) {
      return (
        <DataTable
          caption={l.caption(l.sortedByName)}
          columns={columns}
          rows={[]}
          getRowKey={(row) => String(row.id)}
          renderCard={() => null}
          loading
        />
      );
    }
    if (data.total === 0) {
      return (
        <EmptyState
          icon="search_off"
          title={l.noResult.title}
          text={l.noResult.text}
          action={
            <Button variant="outline" onPress={() => clearFilters()}>
              {tr.panelCommon.filters.clear}
            </Button>
          }
        />
      );
    }
    const from = (data.page - 1) * data.pageSize + 1;
    const to = Math.min(data.page * data.pageSize, data.total);
    return (
      <>
        <DataTable
          caption={l.caption(query.sort === 'name' ? l.sortedByName : l.sortedByUpdated)}
          columns={columns}
          rows={data.items}
          getRowKey={(row) => String(row.id)}
          sortDescriptor={sortDescriptor}
          onSortChange={(descriptor) =>
            change({
              sort: descriptor.column === 'updatedAt' ? 'updatedAt' : 'name',
              order: descriptor.direction === 'descending' ? 'desc' : 'asc',
            })
          }
          renderCard={(row) => (
            <>
              <TableNameLink href={detailAddress(row.id)}>{row.name}</TableNameLink>
              <TableCaption>{t.meta(t.regions[row.region], t.difficulties[row.difficulty], row.version)}</TableCaption>
              <Badge variant={row.approved ? 'verified' : 'expertPending'} />
            </>
          )}
        />
        <Pagination
          summary={l.summary(from, to, data.total)}
          page={data.page}
          pageCount={Math.max(1, Math.ceil(data.total / data.pageSize))}
          onPageChange={(page) => change({ page }, true)}
        />
      </>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title={l.title}
        description={data && !libraryEmpty ? l.description(data.summary.total, data.summary.pending) : undefined}
        action={
          libraryEmpty ? undefined : (
            <ButtonLink icon="add" href={paths.panel.exerciseNew}>
              {l.newExercise}
            </ButtonLink>
          )
        }
      />
      {libraryEmpty ? (
        // XP-3d: first set-up, nothing to filter
        <EmptyState
          icon="directions_run"
          title={l.emptyLibrary.title}
          text={l.emptyLibrary.text}
          action={<ButtonLink href={paths.panel.exerciseNew}>{l.newExercise}</ButtonLink>}
        />
      ) : (
        <>
          <FilterBar
            hasActiveFilters={filtered}
            onClear={() => clearFilters()}
            resultAnnouncement={data ? l.resultCount(data.total) : undefined}
          >
            <FilterSearch label={l.search} value={query.q} onChange={(q) => change({ q })} />
            <SelectField
              variant="filter"
              label={l.regionFilter}
              options={regionOptions}
              value={query.region}
              onChange={(region) => change({ region: region as ExerciseListQuery['region'] })}
            />
            <SelectField
              variant="filter"
              label={l.difficultyFilter}
              options={difficultyOptions}
              value={query.difficulty}
              onChange={(difficulty) => change({ difficulty: difficulty as ExerciseListQuery['difficulty'] })}
            />
            <FilterChips
              label={l.approvalFilter}
              options={[
                { id: 'all', label: l.approvalAll },
                { id: 'pending', label: l.approvalPending, count: data?.summary.pending },
                { id: 'approved', label: l.approvalApproved },
              ]}
              value={query.approval}
              onChange={(approval) => change({ approval: approval as ExerciseListQuery['approval'] })}
            />
          </FilterBar>
          {renderBody()}
        </>
      )}
    </div>
  );
}
