import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import type { SortDescriptor } from 'react-aria-components';
import {
  adminQueryKeys,
  fetchUsers,
  type AccountFilter,
  type AccountListItem,
  type RoleFilter,
  type SortOrder,
  type UserListQuery,
  type UserSortKey,
} from '../../api/admin.ts';
import { Badge } from '../../components/Badge.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import {
  DataTable,
  TableCaption,
  TableMutedText,
  TableNameLink,
  TableNameText,
  type DataTableColumn,
} from '../../components/panel/DataTable.tsx';
import { FilterBar, FilterChips, FilterSearch, type ChipOption } from '../../components/panel/FilterBar.tsx';
import { Pagination } from '../../components/panel/Pagination.tsx';
import { SelectField } from '../../components/panel/SelectField.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import styles from './AdminPage.module.css';
import { displayName, expertPath, formatDate, formatDateTime } from './format.ts';
import { PAGE_SIZE, pageRange, readChoice, readPage, useParamSetter } from './listParams.ts';

const t = tr.admin.users;

// Address slugs (Turkish, like the page addresses) and the API keys they mean
const ROLE_SLUGS = { all: '', user: 'kullanici', expert: 'uzman', admin: 'yonetici' } as const satisfies Record<RoleFilter, string>;
const ACCOUNT_SLUGS = { all: '', open: 'acik', closed: 'pasif' } as const satisfies Record<AccountFilter, string>;
const SORT_SLUGS = { name: 'ad', createdAt: 'kayit', lastSignInAt: 'giris' } as const satisfies Record<UserSortKey, string>;

function keyOfSlug<K extends string>(map: Record<K, string>, slug: string | null, fallback: K): K {
  const found = (Object.keys(map) as K[]).find((key) => map[key] !== '' && map[key] === slug);
  return found ?? fallback;
}

function readQuery(params: URLSearchParams): UserListQuery {
  return {
    q: params.get('q')?.trim().slice(0, 254) ?? '',
    role: keyOfSlug(ROLE_SLUGS, params.get('rol'), 'all'),
    account: keyOfSlug(ACCOUNT_SLUGS, params.get('hesap'), 'all'),
    sort: keyOfSlug(SORT_SLUGS, params.get('sirala'), 'createdAt'),
    order: readChoice<SortOrder>(params, 'sira', ['asc', 'desc'], 'desc'),
    page: readPage(params),
    pageSize: PAGE_SIZE,
  };
}

function AccountCell({ account }: { account: AccountListItem }) {
  if (!account.active || account.firstSignInPending) {
    return (
      <span className={styles.cardBadges}>
        {!account.active ? <Badge variant="inactive" /> : null}
        {account.firstSignInPending ? <Badge variant="firstLoginPending" /> : null}
      </span>
    );
  }
  return <>{t.open}</>;
}

function NameCell({ account }: { account: AccountListItem }) {
  const name = displayName(account);
  // Only experts have a detail page (ekranlar.md § 35.1)
  return (
    <span className={styles.cellStack}>
      {account.role === 'expert' ? (
        <TableNameLink href={expertPath(account.id)}>{name}</TableNameLink>
      ) : (
        <TableNameText>{name}</TableNameText>
      )}
      <TableCaption>{account.email}</TableCaption>
    </span>
  );
}

function lastSignIn(account: AccountListItem) {
  return account.lastSignInAt ? formatDateTime(account.lastSignInAt) : <TableMutedText>{tr.admin.never}</TableMutedText>;
}

const columns: readonly DataTableColumn<AccountListItem>[] = [
  { id: 'name', header: t.columns.name, sortable: true, rowHeader: true, render: (a) => <NameCell account={a} /> },
  { id: 'role', header: t.columns.role, render: (a) => tr.admin.roles[a.role] },
  {
    id: 'createdAt',
    header: t.columns.createdAt,
    sortable: true,
    render: (a) => <span className={styles.nowrap}>{formatDate(a.createdAt)}</span>,
  },
  {
    id: 'lastSignInAt',
    header: t.columns.lastSignIn,
    sortable: true,
    render: (a) => <span className={styles.nowrap}>{lastSignIn(a)}</span>,
  },
  { id: 'account', header: t.columns.account, render: (a) => <AccountCell account={a} /> },
];

function AccountCard({ account }: { account: AccountListItem }) {
  const name = displayName(account);
  return (
    <>
      {account.role === 'expert' ? (
        <TableNameLink href={expertPath(account.id)}>{name}</TableNameLink>
      ) : (
        <TableNameText>{name}</TableNameText>
      )}
      <p className={styles.cardLine}>{`${tr.admin.roles[account.role]} · ${account.email}`}</p>
      <p className={styles.cardLine}>
        {`${t.cardRegistered} ${formatDate(account.createdAt)} · ${t.cardLastSignIn} `}
        {account.lastSignInAt ? formatDateTime(account.lastSignInAt) : tr.admin.never}
      </p>
      {!account.active || account.firstSignInPending ? <AccountCell account={account} /> : null}
    </>
  );
}

// AD-2 "Kullanıcılar" (ekranlar.md § 35): accounts of every role, no health data (KAPSAM § 8, K-24)
export function UsersPage() {
  const [params] = useSearchParams();
  const setParams = useParamSetter();
  const query = readQuery(params);

  const result = useQuery({
    queryKey: adminQueryKeys.users(query),
    queryFn: ({ signal }) => fetchUsers(query, signal),
    placeholderData: keepPreviousData,
  });
  const data = result.data;
  const summary = data?.summary;

  const hasActiveFilters = query.q !== '' || query.role !== 'all' || query.account !== 'all';
  const clearFilters = () => setParams({ q: null, rol: null, hesap: null });

  const chips: ChipOption[] = [
    { id: 'all', label: t.all },
    { id: 'user', label: tr.admin.roles.user, count: summary?.users },
    { id: 'expert', label: tr.admin.roles.expert, count: summary?.experts },
    { id: 'admin', label: tr.admin.roles.admin, count: summary?.admins },
  ];

  const sortDescriptor: SortDescriptor = {
    column: query.sort,
    direction: query.order === 'asc' ? 'ascending' : 'descending',
  };

  function handleSort(descriptor: SortDescriptor) {
    const sort = (['name', 'createdAt', 'lastSignInAt'] as const).find((key) => key === descriptor.column);
    if (!sort) return;
    setParams({
      sirala: sort === 'createdAt' ? null : SORT_SLUGS[sort],
      sira: descriptor.direction === 'ascending' ? 'asc' : null,
    });
  }

  const range = data ? pageRange(data.page, data.pageSize, data.total) : null;
  const sortedBy = t.captions[query.sort];

  let body;
  if (result.isError) {
    body = <ErrorState error={result.error} onRetry={() => void result.refetch()} />;
  } else if (!data) {
    body = (
      <DataTable
        caption={t.caption(sortedBy)}
        columns={columns}
        rows={[]}
        getRowKey={(a) => String(a.id)}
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
          caption={t.caption(sortedBy)}
          columns={columns}
          rows={data.items}
          getRowKey={(a) => String(a.id)}
          renderCard={(a) => <AccountCard account={a} />}
          sortDescriptor={sortDescriptor}
          onSortChange={handleSort}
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

  return (
    <div className={styles.page}>
      <PageHeader
        title={t.title}
        description={summary ? t.description(summary.total, summary.users, summary.experts, summary.admins) : undefined}
        action={
          <ButtonLink href={paths.panel.expertNew} icon="person_add">
            {t.newExpert}
          </ButtonLink>
        }
      />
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
          <SelectField
            variant="filter"
            label={t.accountFilter}
            value={query.account}
            options={(['all', 'open', 'closed'] as const).map((value) => ({ value, label: t.accountOptions[value] }))}
            onChange={(value) => setParams({ hesap: ACCOUNT_SLUGS[value as AccountFilter] || null })}
          />
          <FilterChips
            label={t.roleChips}
            options={chips}
            value={query.role}
            onChange={(id) => setParams({ rol: ROLE_SLUGS[id as RoleFilter] || null })}
          />
        </FilterBar>
        {body}
      </div>
    </div>
  );
}
