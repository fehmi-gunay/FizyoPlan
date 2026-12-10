import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import {
  fetchRuleList,
  ruleQueryKeys,
  type ApprovalFilter,
  type ReadOnlyList,
  type RuleList,
  type RuleListItem,
  type RuleListQuery,
  type RuleSection,
} from '../../api/panel-rules.ts';
import { Badge } from '../../components/Badge.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { DataTable, TableNameLink, type DataTableColumn } from '../../components/panel/DataTable.tsx';
import { FilterBar, FilterChips, FilterSearch } from '../../components/panel/FilterBar.tsx';
import { Skeleton } from '../../components/Skeleton.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { formatDate, numberWithSuffix } from './ruleText.ts';
import styles from './RulesPage.module.css';

const t = tr.panelRules.list;

const APPROVALS: readonly ApprovalFilter[] = ['all', 'pending', 'approved'];

function detailHref(ruleKey: string): string {
  return paths.panel.clinicalRuleDetail.replace(':ruleId', encodeURIComponent(ruleKey));
}

function inForceText(item: RuleListItem): string {
  return item.inForceIsDraft ? `${item.inForceVersion} ${tr.panelRules.draftSuffix}` : String(item.inForceVersion);
}

function StatusBadge({ approved }: { approved: boolean }) {
  return <Badge variant={approved ? 'verified' : 'expertPending'} />;
}

const columns: readonly DataTableColumn<RuleListItem>[] = [
  {
    id: 'rule',
    header: t.columns.rule,
    rowHeader: true,
    render: (item) => <TableNameLink href={detailHref(item.ruleKey)}>{item.description}</TableNameLink>,
  },
  { id: 'status', header: t.columns.status, render: (item) => <StatusBadge approved={item.approved} /> },
  { id: 'version', header: t.columns.version, align: 'end', render: (item) => item.version },
  { id: 'inForce', header: t.columns.inForce, align: 'end', render: (item) => inForceText(item) },
  { id: 'updated', header: t.columns.updated, render: (item) => formatDate(item.updatedAt) },
];

function RuleSectionTable({ section }: { section: RuleSection }) {
  const title = tr.panelRules.sectionTitles[section.type];
  const headingId = `rules-${section.type}`;
  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.sectionTitle}>
        {t.sectionHeading(title, section.count)}
      </h2>
      <div className={styles.tables}>
        <DataTable
          caption={t.tableCaption(title)}
          columns={columns}
          rows={section.items}
          getRowKey={(item) => item.ruleKey}
          renderCard={(item) => (
            <>
              <TableNameLink href={detailHref(item.ruleKey)}>{item.description}</TableNameLink>
              <span className={styles.cardMeta}>{t.cardMeta(item.version, inForceText(item))}</span>
              <span>
                <StatusBadge approved={item.approved} />
              </span>
            </>
          )}
        />
      </div>
    </section>
  );
}

function ReadOnlyListCard({ title, list }: { title: string; list: ReadOnlyList }) {
  return (
    <Card dense as="section">
      <div className={styles.listHead}>
        <CardTitle as="h3">{title}</CardTitle>
        <Badge variant={list.approved ? 'verified' : 'expertPending'} />
      </div>
      <p className={styles.listCount}>{t.lists.optionCount(list.items.length)}</p>
      <ul className={styles.listItems} aria-label={t.lists.itemsLabel(title)}>
        {list.items.map((item) => (
          <li key={item.key}>{item.label}</li>
        ))}
      </ul>
    </Card>
  );
}

function ListsSection({ lists }: { lists: RuleList['lists'] }) {
  return (
    <section aria-labelledby="rules-lists" className={styles.section}>
      <h2 id="rules-lists" className={styles.sectionTitle}>
        {t.lists.title}
      </h2>
      <p className={styles.listsIntro}>{t.lists.description}</p>
      <div className={styles.listCardsWrap}>
        <div className={styles.listCards}>
          <ReadOnlyListCard title={t.lists.chronicConditions} list={lists.chronicConditions} />
          <ReadOnlyListCard title={t.lists.redFlags} list={lists.redFlags} />
        </div>
      </div>
    </section>
  );
}

function TablesSkeleton() {
  return (
    <div className={styles.skeletonSections}>
      {[0, 1, 2].map((index) => (
        <div key={index} className={styles.section}>
          <Skeleton width="12rem" height="1.75rem" />
          <DataTable
            caption={t.title}
            columns={columns}
            rows={[]}
            getRowKey={() => ''}
            renderCard={() => null}
            loading
            skeletonRows={index === 0 ? 4 : 1}
          />
        </div>
      ))}
    </div>
  );
}

// XP-5 "Klinik kurallar" (ekranlar.md § 22). Filters live in the address (`q`, `approval`).
export function RulesPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const approvalParam = params.get('approval');
  const approval: ApprovalFilter = APPROVALS.find((value) => value === approvalParam) ?? 'all';
  const query: RuleListQuery = { q, approval };

  const rules = useQuery({
    queryKey: ruleQueryKeys.list(query),
    queryFn: ({ signal }) => fetchRuleList(query, signal),
    // Typing in the search box keeps the old tables until the new answer comes
    placeholderData: keepPreviousData,
  });

  function setFilter(next: Partial<RuleListQuery>) {
    const merged = { ...query, ...next };
    const nextParams = new URLSearchParams();
    if (merged.q !== '') nextParams.set('q', merged.q);
    if (merged.approval !== 'all') nextParams.set('approval', merged.approval);
    setParams(nextParams, { replace: true });
  }

  const data = rules.data;
  const hasFilters = q !== '' || approval !== 'all';
  const visibleSections = data ? data.sections.filter((section) => section.count > 0) : [];
  const shownCount = visibleSections.reduce((sum, section) => sum + section.count, 0);

  const description = data
    ? data.summary.pending > 0
      ? t.description(data.summary.total, numberWithSuffix(data.summary.pending))
      : t.descriptionNonePending(data.summary.total)
    : undefined;

  const chips = [
    { id: 'all', label: t.chips.all },
    { id: 'pending', label: t.chips.pending, count: data?.summary.pending },
    { id: 'approved', label: t.chips.approved },
  ];

  return (
    <div className={styles.page}>
      <PageHeader
        title={t.title}
        description={description}
        action={
          <ButtonLink href={paths.panel.clinicalRuleNew} icon="add">
            {t.newRule}
          </ButtonLink>
        }
      />
      <FilterBar
        hasActiveFilters={hasFilters}
        onClear={() => setParams(new URLSearchParams(), { replace: true })}
        resultAnnouncement={data ? t.announce(shownCount) : undefined}
      >
        <FilterSearch label={t.search} value={q} onChange={(value) => setFilter({ q: value.trim() })} />
        <FilterChips
          label={t.approvalLabel}
          options={chips}
          value={approval}
          onChange={(id) => setFilter({ approval: id as ApprovalFilter })}
        />
      </FilterBar>

      {!data && rules.isError ? (
        // GE-1b / GE-1c in the place of the tables (XP-5d)
        <ErrorState error={rules.error} onRetry={() => void rules.refetch()} />
      ) : !data ? (
        <TablesSkeleton />
      ) : (
        <>
          {rules.isError ? <ErrorState error={rules.error} onRetry={() => void rules.refetch()} /> : null}
          {visibleSections.length === 0 ? (
            <EmptyState
              icon="search_off"
              title={t.noMatch.title}
              text={t.noMatch.text}
              action={
                <Button variant="outline" onPress={() => setParams(new URLSearchParams(), { replace: true })}>
                  {tr.panelCommon.filters.clear}
                </Button>
              }
            />
          ) : (
            visibleSections.map((section) => <RuleSectionTable key={section.type} section={section} />)
          )}
          <ListsSection lists={data.lists} />
        </>
      )}
    </div>
  );
}
