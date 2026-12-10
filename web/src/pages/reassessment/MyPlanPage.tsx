import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { fetchMyPlan, reassessmentQueryKeys, type MyPlan, type MyPlanAnswer, type PlanStatus } from '../../api/reassessment.ts';
import { Alert } from '../../components/Alert.tsx';
import { Badge, type BadgeVariant } from '../../components/Badge.tsx';
import { ButtonLink } from '../../components/Button.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { formatRange } from './format.ts';
import pageStyles from './Pages.module.css';
import { PastPlanList } from './PastPlanList.tsx';
import { PlanWeekView } from './PlanWeekView.tsx';
import { useFocusHeading } from './useFocusHeading.ts';

const t = tr.reassessment.myPlan;

const WEEKS = 4;

const badgeOf: Partial<Record<PlanStatus, BadgeVariant>> = {
  pending_approval: 'pendingApproval',
  active: 'active',
  suspended: 'suspended',
  under_review: 'underReview',
};

// Names of the locked exercises of the week that holds today (PL-5d; K-17)
function lockedNames(plan: MyPlan): string[] {
  const week = plan.weeks.find((entry) => entry.week === plan.currentWeek);
  const names = new Set<string>();
  for (const day of week?.days ?? []) {
    for (const exercise of day.exercises) if (exercise.locked) names.add(exercise.name);
  }
  return [...names];
}

function selectedWeek(raw: string | null, plan: MyPlan): number {
  const asked = Number(raw);
  if (Number.isInteger(asked) && asked >= 1 && asked <= WEEKS) return asked;
  // The week of today in an open plan, else the last week (ekranlar.md § 17.1)
  return plan.currentWeek ?? WEEKS;
}

function StatusBox({ plan }: { plan: MyPlan }) {
  if (plan.status === 'suspended') {
    return (
      <Alert
        tone="danger"
        icon="pause_circle"
        title={t.suspendedBox.title}
        action={<ButtonLink href={paths.planSuspended}>{t.suspendedBox.action}</ButtonLink>}
      >
        {t.suspendedBox.text}
      </Alert>
    );
  }
  if (plan.status === 'under_review') {
    return (
      <Alert
        tone="info"
        icon="autorenew"
        title={t.underReviewBox.title}
        action={<ButtonLink href={paths.planReassess}>{t.underReviewBox.action}</ButtonLink>}
      >
        {t.underReviewBox.text}
      </Alert>
    );
  }
  if (plan.status === 'pending_approval') {
    return (
      <Alert
        tone="info"
        title={t.pendingBox.title}
        action={<ButtonLink href={paths.planPreview}>{t.pendingBox.action}</ButtonLink>}
      >
        {t.pendingBox.text}
      </Alert>
    );
  }
  const locked = plan.status === 'active' ? lockedNames(plan) : [];
  if (locked.length > 0) {
    const many = locked.length > 1;
    return (
      <Alert tone="warning" icon="lock" title={many ? t.lockedBox.titleMany(locked.length) : t.lockedBox.titleOne(locked[0])}>
        {many ? t.lockedBox.textMany : t.lockedBox.text}
      </Alert>
    );
  }
  return null;
}

function NoOpenPlan({ answer }: { answer: MyPlanAnswer }) {
  const hasPast = answer.pastPlans.length > 0;
  if (!hasPast && !answer.hasSurvey) {
    const e = t.empty.noSurvey;
    return (
      <EmptyState
        icon="event_note"
        title={e.title}
        text={e.text}
        action={<ButtonLink href={paths.survey}>{e.action}</ButtonLink>}
      />
    );
  }
  const e = hasPast ? t.empty.noOpenPlan : t.empty.noPlan;
  return (
    <EmptyState
      icon="event_note"
      title={e.title}
      text={e.text}
      action={<ButtonLink href={paths.planCreate}>{e.action}</ButtonLink>}
    />
  );
}

function PlanContent({ answer, plan }: { answer: MyPlanAnswer; plan: MyPlan }) {
  const [params, setParams] = useSearchParams();
  const week = selectedWeek(params.get('hafta'), plan);
  const badge = badgeOf[plan.status];
  const description =
    plan.startDate && plan.endDate
      ? plan.currentWeek !== null && plan.currentWeekDay !== null
        ? t.description(formatRange(plan.startDate, plan.endDate), plan.currentWeek, plan.currentWeekDay)
        : formatRange(plan.startDate, plan.endDate)
      : undefined;
  return (
    <>
      <PageHeader title={t.title} badge={badge ? <Badge variant={badge} /> : undefined} description={description} />
      <StatusBox plan={plan} />
      {plan.status === 'pending_approval' ? null : (
        <PlanWeekView
          plan={plan}
          today={answer.today}
          week={week}
          // The chosen week stays in the address (`?hafta=3`); the page does not scroll
          onWeekChange={(next) => setParams({ hafta: String(next) }, { replace: true })}
          linksEnabled={plan.status === 'active'}
        />
      )}
    </>
  );
}

function PlanSkeleton() {
  return (
    <Loading>
      <div className={pageStyles.skeleton}>
        <Skeleton width="30%" height="2.25rem" />
        <Skeleton width="45%" height="1.25rem" />
        <Skeleton height="4.5rem" card />
        <div className={pageStyles.skeletonDays}>
          <Skeleton height="10rem" card />
          <Skeleton height="10rem" card />
          <Skeleton height="10rem" card />
        </div>
      </div>
    </Loading>
  );
}

// PL-5 "Planım" (ekranlar.md § 17): the open plan week by week and the past plans.
export function MyPlanPage() {
  const query = useQuery({
    queryKey: reassessmentQueryKeys.myPlan,
    queryFn: ({ signal }) => fetchMyPlan(signal),
  });
  const answer = query.data;
  useFocusHeading(!query.isPending);

  return (
    <div className={pageStyles.page}>
      {answer ? (
        <>
          {answer.plan ? (
            <PlanContent answer={answer} plan={answer.plan} />
          ) : (
            <>
              <PageHeader title={t.title} />
              <NoOpenPlan answer={answer} />
            </>
          )}
          {answer.pastPlans.length > 0 ? <PastPlanList plans={answer.pastPlans} /> : null}
        </>
      ) : query.isError ? (
        // GE-1b / GE-1c: the title stays, the box takes the place of the content
        <>
          <PageHeader title={t.title} />
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </>
      ) : (
        // PL-5h
        <PlanSkeleton />
      )}
    </div>
  );
}
