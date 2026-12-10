import { useQuery } from '@tanstack/react-query';
import { fetchStatistics, PLAN_STATUSES, statisticsQueryKeys, type Statistics } from '../../api/statistics.ts';
import { Alert } from '../../components/Alert.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { StatTile, StatTileGrid } from '../../components/panel/StatTile.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { withSuffix } from '../../strings/statistics.ts';
import { tr } from '../../strings/tr.ts';
import { BarChartCard } from './BarChartCard.tsx';
import {
  formatCount,
  formatEdge,
  formatGeneratedAt,
  formatMean,
  formatP,
  formatPercent,
  formatT,
  isTinyP,
} from './format.ts';
import styles from './Statistics.module.css';

const t = tr.statistics;

// AD-5a: the two success measures (K-20). No value → "Henüz yok" and the reason (AD-5d); 0 is a value and is written.
function SuccessSection({ data }: { data: Statistics['success'] }) {
  const { u, d } = data;
  return (
    <section className={styles.section} aria-labelledby="stats-success">
      <h2 id="stats-success" className={styles.sectionTitle}>
        {t.success.title}
      </h2>
      <StatTileGrid>
        <StatTile
          title={t.success.u.title}
          headingLevel={3}
          value={u.percent === null ? undefined : formatPercent(u.percent)}
          emptyText={t.success.empty}
          description={
            u.percent === null
              ? t.success.u.none
              : t.success.u.description(formatCount(u.reviewedPlans), withSuffix(u.suitablePlans, formatCount(u.suitablePlans), 'possessive'))
          }
        />
        <StatTile
          title={t.success.d.title}
          headingLevel={3}
          value={d.percent === null ? undefined : formatPercent(d.percent)}
          emptyText={t.success.empty}
          description={
            d.percent === null
              ? t.success.d.none
              : t.success.d.description(formatCount(d.plannedItems), withSuffix(d.doneItems, formatCount(d.doneItems), 'possessive'))
          }
        />
      </StatTileGrid>
    </section>
  );
}

// The result box under the tiles: the t-test result at α = 0.05 (K-21). Nothing when the t-test is undefined (s = 0)
function ResultAlert({ sus }: { sus: Statistics['sus'] }) {
  const stats = sus.stats;
  if (!stats || stats.result === null || stats.t === null || stats.p === null) return null;
  const benchmark = formatCount(sus.benchmark);
  const df = formatCount(stats.df);
  const tText = formatT(stats.t);
  const significant = stats.result !== 'no_difference';
  const title =
    stats.result === 'higher'
      ? t.sus.result.higher(withSuffix(sus.benchmark, benchmark, 'ablative'))
      : stats.result === 'lower'
        ? t.sus.result.lower(withSuffix(sus.benchmark, benchmark, 'ablative'))
        : t.sus.result.noDifference(benchmark);
  // DECISION: how to write a p below 0,001 in the result sentence — chose "p < 0,001" alone (it already says it is under
  // 0,05) over "p < 0,001 < 0,05" because the second reads as a typo; KAPSAM silent
  const text = isTinyP(stats.p)
    ? t.sus.result.detailTiny(df, tText)
    : t.sus.result.detail(df, tText, `p = ${formatP(stats.p)}`, significant);
  return (
    <Alert tone="info" title={title}>
      {text}
    </Alert>
  );
}

function SusSection({ data }: { data: Statistics['sus'] }) {
  const { n, target, stats, distribution } = data;
  const enough = stats !== null;
  return (
    <section className={styles.section} aria-labelledby="stats-sus">
      <h2 id="stats-sus" className={styles.sectionTitle}>
        {t.sus.title}
      </h2>
      {enough && n < target ? (
        <Alert tone="info" title={t.sus.targetNote.title(n, target)}>
          {t.sus.targetNote.text}
        </Alert>
      ) : null}
      {!enough ? (
        <Alert tone="info" title={t.sus.needTwo.title}>
          {t.sus.needTwo.text(n)}
        </Alert>
      ) : null}
      <StatTileGrid>
        <StatTile
          title={t.sus.n.title}
          headingLevel={3}
          value={formatCount(n)}
          description={enough ? t.sus.n.description : t.sus.n.descriptionFew(target)}
        />
        {stats ? (
          <>
            <StatTile title={t.sus.mean.title} headingLevel={3} value={formatMean(stats.mean)} description={t.sus.mean.description} />
            <StatTile title={t.sus.sd.title} headingLevel={3} value={formatMean(stats.sd)} description={t.sus.sd.description} />
            {stats.t !== null && stats.p !== null ? (
              <>
                <StatTile
                  title={t.sus.t.title}
                  headingLevel={3}
                  value={formatT(stats.t)}
                  description={t.sus.t.description(withSuffix(data.benchmark, formatCount(data.benchmark), 'dative'), formatCount(stats.df))}
                />
                <StatTile
                  title={t.sus.p.title}
                  headingLevel={3}
                  value={isTinyP(stats.p) ? '< 0,001' : formatP(stats.p)}
                  description={t.sus.p.description}
                />
              </>
            ) : null}
          </>
        ) : null}
      </StatTileGrid>
      <ResultAlert sus={data} />
      {distribution ? (
        <BarChartCard
          title={t.sus.distribution.title}
          description={t.sus.distribution.description(n)}
          nameColumn={t.sus.distribution.rangeColumn}
          valueColumn={t.sus.distribution.countColumn}
          // High scores first (§ 7.40: the ranges run from high to low)
          rows={[...distribution]
            .reverse()
            .map((bin) => ({ key: String(bin.min), name: `${formatEdge(bin.min)}–${formatEdge(bin.max)}`, value: bin.count }))}
        />
      ) : null}
    </section>
  );
}

function PlansSection({ data }: { data: Statistics['plans'] }) {
  return (
    <section className={styles.section} aria-labelledby="stats-plans">
      <h2 id="stats-plans" className={styles.sectionTitle}>
        {t.plans.title}
      </h2>
      {data.total === 0 ? (
        <EmptyState icon="monitoring" title={t.plans.empty.title} text={t.plans.empty.text} />
      ) : (
        <BarChartCard
          title={t.plans.chartTitle}
          description={t.plans.description(data.total)}
          nameColumn={t.plans.statusColumn}
          valueColumn={t.plans.countColumn}
          rows={PLAN_STATUSES.map((status) => ({ key: status, name: t.plans.names[status], value: data.byStatus[status] }))}
        />
      )}
    </section>
  );
}

// AD-5e: two tiles, five tiles and two cards (ekranlar.md § 38.2)
function StatisticsSkeleton() {
  return (
    <Loading>
      <div className={styles.page}>
        <StatTileGrid>
          <Skeleton height="8rem" card />
          <Skeleton height="8rem" card />
        </StatTileGrid>
        <StatTileGrid>
          {[0, 1, 2, 3, 4].map((n) => (
            <Skeleton key={n} height="8rem" card />
          ))}
        </StatTileGrid>
        <Skeleton height="16rem" card />
        <Skeleton height="16rem" card />
      </div>
    </Loading>
  );
}

// AD-5 "İstatistik" (ekranlar.md § 38, admin only): totals calculated when the page opens, no export, no refresh. Never
// a person's score or answers (K-19, K-21).
export function StatisticsPage() {
  const query = useQuery({
    queryKey: statisticsQueryKeys.all,
    queryFn: ({ signal }) => fetchStatistics(signal),
    // Calculated at the time of the request: every visit asks again
    staleTime: 0,
  });
  const data = query.data;

  return (
    <div className={styles.page}>
      <PageHeader title={t.title} description={data ? t.description(formatGeneratedAt(data.generatedAt)) : undefined} />
      {data ? (
        <>
          <SuccessSection data={data.success} />
          <SusSection data={data.sus} />
          <PlansSection data={data.plans} />
        </>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <StatisticsSkeleton />
      )}
    </div>
  );
}
