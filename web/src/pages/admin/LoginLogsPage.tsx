import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { SortDescriptor } from 'react-aria-components';
import { useSearchParams } from 'react-router';
import {
  adminQueryKeys,
  fetchLoginLogs,
  LOG_EVENTS,
  type LogEventFilter,
  type LoginLogItem,
  type LoginLogQuery,
  type LogResultFilter,
  type SortOrder,
} from '../../api/admin.ts';
import { Badge } from '../../components/Badge.tsx';
import { Button } from '../../components/Button.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import {
  DataTable,
  TableCaption,
  TableMutedText,
  TableNameText,
  type DataTableColumn,
} from '../../components/panel/DataTable.tsx';
import { FilterBar, FilterChips, FilterSearch, type ChipOption } from '../../components/panel/FilterBar.tsx';
import { Pagination } from '../../components/panel/Pagination.tsx';
import { SelectField } from '../../components/panel/SelectField.tsx';
import { tr } from '../../strings/tr.ts';
import styles from './AdminPage.module.css';
import { DateRangeFilter } from './DateRangeFilter.tsx';
import { formatDateTime, formatDay, todayInIstanbul } from './format.ts';
import {
  checkRange,
  dateParam,
  DEFAULT_PRESET,
  PAGE_SIZE,
  pageRange,
  parseDateParam,
  readChoice,
  readPage,
  selectionRange,
  useParamSetter,
  type DateSelection,
} from './listParams.ts';

const t = tr.admin.logs;

const RESULT_SLUGS = { all: '', success: 'basarili', failure: 'basarisiz' } as const satisfies Record<LogResultFilter, string>;

function resultOf(slug: string | null): LogResultFilter {
  return slug === RESULT_SLUGS.success ? 'success' : slug === RESULT_SLUGS.failure ? 'failure' : 'all';
}

function userLabel(item: LoginLogItem): { name: string | null; role: string | null } {
  if (item.subject === 'user' && item.user) {
    return {
      name: item.user.displayName,
      // The role under the name, except for plain users (ekranlar.md § 37.1)
      role: item.user.role === 'user' ? null : tr.admin.roles[item.user.role],
    };
  }
  return { name: null, role: null };
}

function UserCell({ item }: { item: LoginLogItem }) {
  const { name, role } = userLabel(item);
  if (name === null) {
    return <TableMutedText>{item.subject === 'deleted_user' ? t.deletedUser : t.unknownAccount}</TableMutedText>;
  }
  return (
    <span className={styles.cellStack}>
      <span>{name}</span>
      {role ? <TableCaption>{role}</TableCaption> : null}
    </span>
  );
}

function eventLabel(item: LoginLogItem): string {
  const label = t.events[item.event];
  return item.actor ? t.eventWithActor(label, item.actor.displayName) : label;
}

function ResultCell({ item }: { item: LoginLogItem }) {
  return (
    <span className={styles.cellStack}>
      <Badge variant={item.result === 'success' ? 'loginSuccess' : 'loginFailure'} />
      {item.result === 'failure' && item.failureReason ? <TableCaption>{t.failures[item.failureReason]}</TableCaption> : null}
    </span>
  );
}

const columns: readonly DataTableColumn<LoginLogItem>[] = [
  {
    id: 'at',
    header: t.columns.at,
    sortable: true,
    rowHeader: true,
    render: (item) => <span className={styles.nowrap}>{formatDateTime(item.at)}</span>,
  },
  { id: 'user', header: t.columns.user, render: (item) => <UserCell item={item} /> },
  { id: 'event', header: t.columns.event, render: (item) => eventLabel(item) },
  { id: 'result', header: t.columns.result, render: (item) => <ResultCell item={item} /> },
  { id: 'ip', header: t.columns.ip, render: (item) => <span className={styles.nowrap}>{item.ip}</span> },
];

function LogCard({ item }: { item: LoginLogItem }) {
  const { name } = userLabel(item);
  const who = name ?? (item.subject === 'deleted_user' ? t.deletedUser : t.unknownAccount);
  return (
    <>
      <TableNameText>{formatDateTime(item.at)}</TableNameText>
      <p className={styles.cardLine}>{`${who} · ${eventLabel(item)} · ${item.ip}`}</p>
      <ResultCell item={item} />
    </>
  );
}

function rangeLabel(selection: DateSelection, from: string, to: string): string {
  return selection.kind === 'preset' ? t.ranges[selection.preset] : `${formatDay(from)} – ${formatDay(to)}`;
}

// AD-4 "Giriş kayıtları" (ekranlar.md § 37): K-25, admins only, kept one year, no health data
export function LoginLogsPage() {
  const [params] = useSearchParams();
  const setParams = useParamSetter();
  const today = todayInIstanbul();

  // A range in the address that breaks the rules of § 7.39 (too old, in the future, reversed) is the default
  const parsed = parseDateParam(params.get('tarih'));
  const selection: DateSelection =
    parsed.kind === 'custom' && checkRange(parsed.range.from, parsed.range.to, today) !== null
      ? { kind: 'preset', preset: DEFAULT_PRESET }
      : parsed;
  const { from, to } = selectionRange(selection, today);
  const query: LoginLogQuery = {
    q: params.get('q')?.trim().slice(0, 254) ?? '',
    from,
    to,
    event: readChoice<LogEventFilter>(params, 'olay', ['all', ...LOG_EVENTS], 'all'),
    result: resultOf(params.get('sonuc')),
    order: readChoice<SortOrder>(params, 'sira', ['asc', 'desc'], 'desc'),
    page: readPage(params),
    pageSize: PAGE_SIZE,
  };

  const result = useQuery({
    queryKey: adminQueryKeys.loginLogs(query),
    queryFn: ({ signal }) => fetchLoginLogs(query, signal),
    placeholderData: keepPreviousData,
  });
  const data = result.data;

  const hasActiveFilters =
    query.q !== '' || dateParam(selection) !== null || query.event !== 'all' || query.result !== 'all';
  const clearFilters = () => setParams({ q: null, tarih: null, olay: null, sonuc: null });

  const chips: ChipOption[] = [
    { id: 'all', label: t.all },
    { id: 'success', label: t.success },
    { id: 'failure', label: t.failure, count: data?.summary.failureCount },
  ];

  const sortDescriptor: SortDescriptor = {
    column: 'at',
    direction: query.order === 'asc' ? 'ascending' : 'descending',
  };

  const range = data ? pageRange(data.page, data.pageSize, data.total) : null;

  let body;
  if (result.isError) {
    body = <ErrorState error={result.error} onRetry={() => void result.refetch()} />;
  } else if (!data) {
    body = (
      <DataTable
        caption={t.caption(query.order)}
        columns={columns}
        rows={[]}
        getRowKey={(item) => String(item.id)}
        renderCard={() => null}
        loading
      />
    );
  } else if (data.total === 0) {
    body = (
      <EmptyState
        icon="search_off"
        title={t.empty.title}
        text={t.empty.text}
        action={
          <Button variant="outline" onPress={clearFilters}>
            {tr.panelCommon.filters.clear}
          </Button>
        }
      />
    );
  } else {
    body = (
      <>
        <DataTable
          caption={t.caption(query.order)}
          columns={columns}
          rows={data.items}
          getRowKey={(item) => String(item.id)}
          renderCard={(item) => <LogCard item={item} />}
          sortDescriptor={sortDescriptor}
          onSortChange={(descriptor) => setParams({ sira: descriptor.direction === 'ascending' ? 'asc' : null })}
        />
        {range ? (
          <Pagination
            summary={t.summary(range.from, range.to, data.total)}
            page={data.page}
            pageCount={range.pageCount}
            onPageChange={(page) => setParams({ sayfa: page === 1 ? null : String(page) })}
          />
        ) : null}
      </>
    );
  }

  const description = data
    ? t.description(
        rangeLabel(selection, data.summary.from, data.summary.to),
        data.total,
        !hasActiveFilters,
      )
    : undefined;

  return (
    <div className={styles.page}>
      <PageHeader title={t.title} description={description} />
      <div>
        <FilterBar
          hasActiveFilters={hasActiveFilters}
          onClear={clearFilters}
          resultAnnouncement={data ? t.announce(data.total) : undefined}
        >
          <FilterSearch
            label={t.search}
            value={params.get('q') ?? ''}
            onChange={(value) => setParams({ q: value.trim() === '' ? null : value }, { replace: true })}
          />
          <DateRangeFilter
            selection={selection}
            today={today}
            onChange={(next) => setParams({ tarih: dateParam(next) })}
          />
          <SelectField
            variant="filter"
            label={t.eventFilter}
            value={query.event}
            options={[
              { value: 'all', label: t.all },
              ...LOG_EVENTS.map((value) => ({ value, label: t.events[value] })),
            ]}
            onChange={(value) => setParams({ olay: value === 'all' ? null : value })}
          />
          <FilterChips
            label={t.resultChips}
            options={chips}
            value={query.result}
            onChange={(id) => setParams({ sonuc: RESULT_SLUGS[id as LogResultFilter] || null })}
          />
        </FilterBar>
        {body}
      </div>
    </div>
  );
}
