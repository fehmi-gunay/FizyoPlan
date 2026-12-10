import { useQuery } from '@tanstack/react-query';
import { fetchProgress, progressQueryKeys, type ProgressPlanData, type ProgressPlanStatus } from '../../api/progress.ts';
import { Badge, type BadgeVariant } from '../../components/Badge.tsx';
import { ButtonLink } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { parseDay } from './chartLayout.ts';
import { ChartCard } from './ChartCard.tsx';
import { SummaryCard } from './SummaryCard.tsx';
import { WeeksCard } from './WeeksCard.tsx';
import styles from './ProgressPage.module.css';

const t = tr.progress;

const BADGE: Record<ProgressPlanStatus, BadgeVariant> = {
  active: 'active',
  suspended: 'suspended',
  under_review: 'underReview',
  completed: 'completed',
  terminated: 'terminated',
};

// "22 Mart – 18 Nisan planı · 3. hafta, 3. gün", or "· tamamlandı" once the plan is over
function describe(data: ProgressPlanData): string {
  const start = parseDay(data.plan.startDate);
  const end = parseDay(data.plan.endDate);
  const range = t.planRange(start.month, start.day, end.month, end.day);
  const { status, currentWeek, currentWeekDay } = data.plan;
  if (status === 'completed') return `${range} · ${t.finished}`;
  if (status === 'terminated') return `${range} · ${t.terminated}`;
  if (currentWeek !== null && currentWeekDay !== null) return `${range} · ${t.weekAndDay(currentWeek, currentWeekDay)}`;
  return range;
}

function PageSkeleton() {
  return (
    <Loading>
      <div className={styles.skeleton}>
        <Skeleton width="30%" height="2rem" />
        <Skeleton width="55%" height="1.25rem" />
        <Skeleton height="6rem" card />
        <div className={styles.grid}>
          <Skeleton height="15rem" card />
          <Skeleton height="15rem" card />
        </div>
      </div>
    </Loading>
  );
}

// PR-1 "İlerleme" (ekranlar.md § 19): the plan's done share, the pain and difficulty chart and the weeks. The current
// plan, or the latest finished one when none is open (KAPSAM § 9.2); the API says which block to draw (`state`).
export function ProgressPage() {
  const query = useQuery({
    queryKey: progressQueryKeys.current,
    queryFn: ({ signal }) => fetchProgress(signal),
  });
  const data = query.data;

  if (!data) {
    return (
      <div className={styles.page}>
        {query.isError ? (
          <>
            <PageHeader title={t.title} />
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </>
        ) : (
          <PageSkeleton />
        )}
      </div>
    );
  }

  // PR-1d: no plan yet, or a plan that waits for approval
  if (data.state === 'no_plan' || data.state === 'pending_approval') {
    const block =
      data.state === 'pending_approval' ? (
        <EmptyState
          icon="show_chart"
          title={t.pending.title}
          text={t.pending.text}
          action={
            <ButtonLink href={paths.planPreview}>
              {t.pending.review}
            </ButtonLink>
          }
        />
      ) : (
        <EmptyState
          icon="show_chart"
          title={t.noPlan.title}
          text={t.noPlan.text}
          action={
            <ButtonLink href={data.hasSurvey ? paths.planCreate : paths.survey}>
              {data.hasSurvey ? t.noPlan.createPlan : t.noPlan.fillSurvey}
            </ButtonLink>
          }
        />
      );
    return (
      <div className={styles.page}>
        <PageHeader title={t.title} />
        <Card as="section">{block}</Card>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader title={t.title} badge={<Badge variant={BADGE[data.plan.status]} />} description={describe(data)} />
      <SummaryCard summary={data.summary} />
      <div className={styles.grid}>
        <ChartCard series={data.series} thresholds={data.thresholds} />
        <WeeksCard weeks={data.weeks} />
      </div>
    </div>
  );
}
