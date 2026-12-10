import { useQuery } from '@tanstack/react-query';
import { useParams, useSearchParams } from 'react-router';
import { fetchPastPlan, reassessmentQueryKeys } from '../../api/reassessment.ts';
import { Badge } from '../../components/Badge.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { formatRange, withPossessive } from './format.ts';
import pageStyles from './Pages.module.css';
import { PlanWeekView } from './PlanWeekView.tsx';
import { useFocusHeading } from './useFocusHeading.ts';

const t = tr.reassessment.history;

const WEEKS = 4;
// A date after every plan day: on a finished plan no day is "today" and no row waits
const AFTER_PLAN = '9999-12-31';

// PL-5f "Geçmiş plan" (ekranlar.md § 17.3): a finished plan, read only; no row is a link.
export function PastPlanPage() {
  const planId = Number(useParams().planId);
  const [params, setParams] = useSearchParams();
  const query = useQuery({
    queryKey: reassessmentQueryKeys.pastPlan(planId),
    // A bad id in the address is answered by the server (400), so there is no separate check here
    queryFn: ({ signal }) => fetchPastPlan(planId, signal),
  });
  useFocusHeading(!query.isPending);

  const back = { label: t.back, href: paths.plan };
  const plan = query.data?.plan;

  if (plan && plan.startDate && plan.endDate) {
    const asked = Number(params.get('hafta'));
    // The last week is chosen unless the address names one (ekranlar.md § 17.1)
    const week = Number.isInteger(asked) && asked >= 1 && asked <= WEEKS ? asked : WEEKS;
    const summary = tr.reassessment.history.summary(plan.totalCount, withPossessive(plan.doneCount), plan.percent);
    return (
      <div className={pageStyles.page}>
        <PageHeader
          back={back}
          title={t.pageTitle(formatRange(plan.startDate, plan.endDate))}
          badge={<Badge variant={plan.status === 'completed' ? 'completed' : 'terminated'} />}
          description={t.pageDescription(summary, t.readOnly)}
        />
        <PlanWeekView
          plan={plan}
          today={AFTER_PLAN}
          week={week}
          onWeekChange={(next) => setParams({ hafta: String(next) }, { replace: true })}
          linksEnabled={false}
        />
      </div>
    );
  }

  return (
    <div className={pageStyles.page}>
      <PageHeader back={back} title={tr.reassessment.myPlan.title} />
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <Loading>
          <div className={pageStyles.skeleton}>
            <Skeleton height="4.5rem" card />
            <div className={pageStyles.skeletonDays}>
              <Skeleton height="10rem" card />
              <Skeleton height="10rem" card />
              <Skeleton height="10rem" card />
            </div>
          </div>
        </Loading>
      )}
    </div>
  );
}
