import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { isApiError } from '../../api/client.ts';
import {
  fetchReassessmentStatus,
  reassessmentQueryKeys,
  startReassessment,
  type ReassessmentStatus,
  type SuspensionInfo,
} from '../../api/reassessment.ts';
import { Alert } from '../../components/Alert.tsx';
import { Badge } from '../../components/Badge.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { Icon } from '../../components/Icon.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { paths } from '../../routes.ts';
import { sessionQueryKey } from '../../session/session.ts';
import { tr } from '../../strings/tr.ts';
import { formatDayAt, formatMomentAt, formatRange, istanbulDayOf } from './format.ts';
import pageStyles from './Pages.module.css';
import { StepList, type Step } from './StepList.tsx';
import { useFocusHeading } from './useFocusHeading.ts';
import { WaitingView } from './WaitingView.tsx';

const t = tr.reassessment.suspended;

// K-13: "Köprü kurma için 7 Nisan'da ağrıyı 7 olarak bildirdiniz. 7 ve üstü ağrı, güvenliğiniz için planı durdurur.
// Ağrınız şiddetliyse ya da geçmiyorsa bir uzmana başvurun."
function whyText(suspension: SuspensionInfo): string {
  const dateAt = formatDayAt(istanbulDayOf(suspension.suspendedAt));
  const reports = suspension.reasons.map((reason) =>
    reason.measure === 'pain'
      ? t.why.reportPain(suspension.exerciseName, dateAt, reason.value)
      : t.why.reportDifficulty(suspension.exerciseName, dateAt, reason.value),
  );
  const limits = suspension.reasons.map((reason) =>
    reason.measure === 'pain' ? t.why.limitPain(reason.threshold) : t.why.limitDifficulty(reason.threshold),
  );
  const body = reports.length > 0 ? [...reports, ...limits] : [t.why.unknown];
  return [...body, t.why.advice].join(' ');
}

interface SteppedProps {
  status: ReassessmentStatus;
  onStart: () => void;
}

function buildSteps({ status, onStart }: SteppedProps): Step[] {
  const updated = status.surveyUpdatedAt;
  const ready = status.canReassess;
  return [
    {
      id: 'survey',
      state: updated ? 'done' : 'current',
      title: t.step1.title,
      text: t.step1.text,
      content: updated ? (
        <div className={pageStyles.done}>
          <span className={pageStyles.doneText}>
            <Icon name="check_circle" size={1.25} />
            {t.step1.done(formatMomentAt(updated))}
          </span>
          <ButtonLink href={paths.survey} variant="text">
            {t.step1.view}
          </ButtonLink>
        </div>
      ) : (
        <ButtonLink href={paths.survey}>{t.step1.action}</ButtonLink>
      ),
    },
    {
      id: 'reassess',
      state: ready ? 'current' : 'locked',
      title: t.step2.title,
      text: t.step2.text,
      content: ready ? (
        <Button icon="autorenew" onPress={onStart} autoFocus>
          {t.step2.action}
        </Button>
      ) : (
        <p className={pageStyles.lockedText}>{t.step2.locked}</p>
      ),
    },
  ];
}

function PageSkeleton() {
  return (
    <div className={`${pageStyles.page} ${pageStyles.narrow}`}>
      <Loading>
        <div className={pageStyles.skeleton}>
          <Skeleton width="45%" height="2.25rem" />
          <Skeleton height="6rem" card />
          <Skeleton height="8rem" card />
        </div>
      </Loading>
    </div>
  );
}

// PL-6a / PL-6b / PL-6f (ekranlar.md § 18): why the plan stopped and the two steps to go on. "Yeniden değerlendir"
// runs here: while it runs the page shows PL-6c, and the answer opens the result page.
export function PlanSuspendedPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // PL-6f: the system could not decide (the plan stays suspended); the box shows until the next try
  const [failed, setFailed] = useState(false);
  // ERR_INVALID_STATE: the plan is no longer suspended or the survey was not updated (another tab)
  const [changed, setChanged] = useState(false);

  // A survey saved on SV-1 changes this answer: always read it fresh when the page opens
  const query = useQuery({
    queryKey: reassessmentQueryKeys.status,
    queryFn: ({ signal }) => fetchReassessmentStatus(signal),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const mutation = useMutation({
    mutationFn: startReassessment,
    onSuccess: (result) => {
      // The result lives only in this answer (docs/api/reassessment.md): it goes to the result page in the router state
      void navigate(paths.planReassess, { state: { result } });
      // The plan, Today and progress changed; only the session stays
      void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== sessionQueryKey[0] });
    },
    onError: (error) => {
      // 401: the session ended; the session flow (queryClient) sends the person to sign-in, no PL-6f box
      if (isApiError(error) && error.status === 401) return;
      if (isApiError(error) && error.code === 'ERR_INVALID_STATE') {
        setChanged(true);
        void query.refetch();
        return;
      }
      // ERR_RULE_NOT_FOUND, ERR_DB_CONNECTION and a lost connection: the transaction rolled back, the plan is still suspended
      setFailed(true);
    },
  });

  const status = query.data;
  const canShow = status?.plan?.status === 'suspended' && status.suspension !== null;
  useFocusHeading(canShow === true && !status?.canReassess);

  const busy = mutation.isPending || mutation.isSuccess;
  if (busy) return <WaitingView />;

  if (!status) {
    if (query.isError) {
      return (
        <div className={`${pageStyles.page} ${pageStyles.narrow}`}>
          <PageHeader title={t.title} />
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        </div>
      );
    }
    return <PageSkeleton />;
  }

  // Not suspended: PL-5 opens (ekranlar.md § 18.1); a plan under review waits on the result page.
  // After "Planınızın durumu değişti" the box stays so the person reads it before leaving.
  if (!changed) {
    if (status.plan?.status === 'under_review') return <Navigate to={paths.planReassess} replace />;
    if (!canShow) return <Navigate to={paths.plan} replace />;
  }

  const suspension = status.suspension;
  const plan = status.plan;
  const dates = plan?.startDate && plan.endDate ? formatRange(plan.startDate, plan.endDate) : null;
  const description =
    dates && suspension ? t.description(dates, formatDayAt(istanbulDayOf(suspension.suspendedAt))) : undefined;

  return (
    <div className={`${pageStyles.page} ${pageStyles.narrow}`}>
      <PageHeader
        title={t.title}
        badge={changed ? undefined : <Badge variant="suspended" />}
        description={changed ? undefined : description}
      />
      {changed ? (
        <Alert
          tone="warning"
          icon="info"
          announce
          title={t.changedBox.title}
          action={
            <ButtonLink href={paths.plan} variant="outline">
              {t.changedBox.action}
            </ButtonLink>
          }
        >
          {t.changedBox.text}
        </Alert>
      ) : null}
      {failed ? (
        <Alert tone="warning" icon="info" announce title={t.failedBox.title}>
          {t.failedBox.text}
        </Alert>
      ) : null}
      {changed ? null : (
        <>
          {suspension ? (
            <Alert tone="danger" icon="pause_circle" title={t.why.title}>
              {whyText(suspension)}
            </Alert>
          ) : null}
          <h2 className={pageStyles.sectionTitle}>{t.stepsTitle}</h2>
          <StepList
            label={t.stepsLabel}
            steps={buildSteps({
              status,
              onStart: () => {
                setFailed(false);
                mutation.mutate();
              },
            })}
          />
        </>
      )}
    </div>
  );
}
