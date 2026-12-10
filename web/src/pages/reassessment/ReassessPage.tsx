import { useQuery } from '@tanstack/react-query';
import { Navigate, useLocation } from 'react-router';
import {
  fetchReassessmentStatus,
  reassessmentQueryKeys,
  type ReassessmentResult,
} from '../../api/reassessment.ts';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import pageStyles from './Pages.module.css';
import { ResultView } from './ResultView.tsx';
import { WaitingView } from './WaitingView.tsx';

const POLL_MS = 3000;

// The result comes in the router state from "Yeniden değerlendir" (PlanSuspendedPage); it survives a reload
function resultFromState(state: unknown): ReassessmentResult | null {
  if (typeof state !== 'object' || state === null || !('result' in state)) return null;
  const result = (state as { result: unknown }).result;
  if (typeof result !== 'object' || result === null || !('outcome' in result) || !('plan' in result)) return null;
  return result as ReassessmentResult;
}

// PL-6c / PL-6d / PL-6e (ekranlar.md § 18.2, § 18.3): the result of a reassessment, or the waiting block while a plan
// is still under review ("Sonucu gör" on PL-5).
// DECISION: opening this address with no result in hand and the plan no longer under review shows PL-5, not a
// stored result — docs/api/reassessment.md keeps the result only in the `start` answer.
export function ReassessPage() {
  const result = resultFromState(useLocation().state);
  const query = useQuery({
    queryKey: reassessmentQueryKeys.status,
    queryFn: ({ signal }) => fetchReassessmentStatus(signal),
    enabled: result === null,
    staleTime: 0,
    refetchOnMount: 'always',
    // While the plan is under review the answer is a few seconds away: look again
    refetchInterval: (q) => (q.state.data?.plan?.status === 'under_review' ? POLL_MS : false),
  });

  if (result) return <ResultView result={result} />;

  const status = query.data;
  if (!status) {
    if (query.isError) {
      return (
        <div className={`${pageStyles.page} ${pageStyles.narrow}`}>
          <PageHeader title={tr.reassessment.myPlan.title} />
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </div>
      );
    }
    return (
      <div className={`${pageStyles.page} ${pageStyles.narrow}`}>
        <Loading>
          <div className={pageStyles.skeleton}>
            <Skeleton width="45%" height="2.25rem" />
            <Skeleton height="8rem" card />
          </div>
        </Loading>
      </div>
    );
  }

  if (status.plan?.status === 'under_review') return <WaitingView />;
  if (status.plan?.status === 'suspended') return <Navigate to={paths.planSuspended} replace />;
  return <Navigate to={paths.plan} replace />;
}
