import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import {
  exerciseDayQueryKeys,
  fetchExerciseDay,
  type CompleteResponse,
  type PlanExerciseDetail,
} from '../../api/exercise-day.ts';
import { isApiError } from '../../api/client.ts';
import { reassessmentQueryKeys } from '../../api/reassessment.ts';
import { progressQueryKeys } from '../../api/progress.ts';
import { todayQueryKeys } from '../../api/today.ts';
import { Alert } from '../../components/Alert.tsx';
import { Badge } from '../../components/Badge.tsx';
import { BackLink } from '../../components/BackLink.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { toast } from '../../components/toastQueue.ts';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { NoPermissionPage, NotFoundPage } from '../GeErrorPages.tsx';
import { dayMonth, dayMonthWeekday } from '../today/dates.ts';
import { DoseCard } from './DoseCard.tsx';
import styles from './ExerciseDayPage.module.css';
import { HowWasItDialog } from './HowWasItDialog.tsx';
import { VideoPlayer } from './VideoPlayer.tsx';

const t = tr.exerciseDay;

// Where the back link goes: from "Planım" (`?kaynak=plan&hafta=3`) back to that week, else to "Bugün"
// (ekranlar.md § 10.3 "Planım'dan açılınca")
function useBackTarget(): { label: string; href: string } {
  const [params] = useSearchParams();
  if (params.get('kaynak') !== 'plan') return { label: t.back.today, href: paths.today };
  const week = Number(params.get('hafta'));
  const valid = Number.isInteger(week) && week >= 1 && week <= 4;
  return { label: t.back.plan, href: valid ? `${paths.plan}?hafta=${week}` : paths.plan };
}

function parseId(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function Steps({ steps }: { steps: readonly string[] }) {
  return (
    <section className={styles.steps} aria-labelledby="exercise-steps">
      <h2 id="exercise-steps" className={styles.stepsTitle}>
        {t.steps.title}
      </h2>
      <ol className={styles.stepList}>
        {steps.map((step, index) => (
          // The list is fixed for one answer: the position is the identity
          <li key={index}>{step}</li>
        ))}
      </ol>
    </section>
  );
}

function PageSkeleton({ back }: { back: { label: string; href: string } }) {
  return (
    <div className={styles.page}>
      <h1 className="visually-hidden">{t.loadingTitle}</h1>
      <BackLink href={back.href}>{back.label}</BackLink>
      <Loading>
        <div className={styles.skeletonStack}>
          <Skeleton width="45%" height="2.25rem" />
          <Skeleton width="30%" height="1.5rem" />
          <div className={styles.layout}>
            <Skeleton height="14rem" card />
            <Skeleton height="10rem" card />
          </div>
          <Skeleton height="1.5rem" />
          <Skeleton height="1.5rem" />
          <Skeleton height="1.5rem" />
          <Skeleton height="1.5rem" />
        </div>
      </Loading>
    </div>
  );
}

// EX-1 body: video + dose in two columns from 56 em, then the steps and the main button
function Body({ detail, onComplete }: { detail: PlanExerciseDetail; onComplete: () => void }) {
  const { exercise } = detail;
  if (detail.locked) {
    // EX-1h: only the warning; no video, dose, steps or button (K-17)
    return (
      <Alert tone="warning" icon="lock" title={t.locked.title}>
        {t.locked.text}
      </Alert>
    );
  }
  const steps = exercise.steps ?? [];
  return (
    <>
      {detail.done ? (
        <Alert tone="success" title={detail.isToday ? t.done.today : t.done.past}>
          {detail.feedback ? t.done.feedback(detail.feedback.pain, detail.feedback.difficulty) : null}
        </Alert>
      ) : null}
      {!detail.done && !detail.isToday && detail.canMark ? (
        <Alert tone="info" title={t.past.title(dayMonthWeekday(detail.date))}>
          {t.past.text(dayMonth(detail.planEndDate))}
        </Alert>
      ) : null}
      <div className={styles.layout}>
        <div className={styles.video}>
          <VideoPlayer key={detail.id} url={exercise.videoUrl} name={exercise.name} />
          <p className={styles.notice}>{t.video.notice}</p>
        </div>
        <div className={styles.dose}>
          <DoseCard key={detail.id} dose={detail} withTimer={detail.canMark} />
        </div>
      </div>
      {steps.length > 0 ? <Steps steps={steps} /> : null}
      {detail.canMark ? (
        <div className={styles.complete}>
          <Button icon="check" onPress={onComplete}>
            {t.complete}
          </Button>
        </div>
      ) : null}
    </>
  );
}

// EX-1 "Egzersiz detayı ve video" and EX-2 "Nasıldı?" (ekranlar.md § 10, § 11): one exercise on one plan day,
// answer of GET /api/exercise-day/:planExerciseId (docs/api/exercise-day.md).
export function ExerciseDayPage() {
  const params = useParams();
  const id = parseId(params.planExerciseId);
  const back = useBackTarget();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [rateOpen, setRateOpen] = useState(false);

  const query = useQuery({
    queryKey: exerciseDayQueryKeys.detail(id ?? 0),
    queryFn: ({ signal }) => fetchExerciseDay(id ?? 0, signal),
    enabled: id !== null,
  });

  if (id === null) return <NotFoundPage shell="user" />;

  const detail = query.data?.planExercise;

  if (!detail) {
    const error: unknown = query.error;
    if (query.isError && isApiError(error)) {
      if (error.code === 'ERR_FORBIDDEN') return <NoPermissionPage shell="user" />;
      if (error.code === 'ERR_INVALID_INPUT' || error.code === 'ERR_NOT_FOUND') return <NotFoundPage shell="user" />;
      if (error.code === 'ERR_INVALID_STATE') {
        // The plan is not active or the day has not come (docs/api/exercise-day.md): the row was not a link
        return (
          <EmptyState
            headingLevel={1}
            icon="event_note"
            title={t.unavailable.title}
            text={t.unavailable.text}
            action={<ButtonLink href={paths.today}>{t.backToToday}</ButtonLink>}
          />
        );
      }
    }
    if (query.isError) {
      return (
        <div className={styles.page}>
          <h1 className="visually-hidden">{t.loadingTitle}</h1>
          <BackLink href={back.href}>{back.label}</BackLink>
          <ErrorState error={error} onRetry={() => void query.refetch()} />
        </div>
      );
    }
    return <PageSkeleton back={back} />;
  }

  const { exercise } = detail;
  const badge = detail.locked ? <Badge variant="locked" /> : detail.done ? <Badge variant="done" /> : undefined;

  // K-12, K-13: the plan may be suspended by this save. TD-1 reads the new state fresh; the plan and progress pages
  // too. After a normal save the toast and the focus on the next "Başla" (TD-1f); after a suspension TD-1e speaks
  // for itself.
  const saved = (result: CompleteResponse) => {
    queryClient.removeQueries({ queryKey: todayQueryKeys.today });
    void queryClient.invalidateQueries({ queryKey: progressQueryKeys.current });
    void queryClient.invalidateQueries({ queryKey: reassessmentQueryKeys.all });
    void queryClient.invalidateQueries({ queryKey: exerciseDayQueryKeys.detail(detail.id) });
    const suspended = result.plan.status === 'suspended';
    if (!suspended) toast(t.saved);
    void navigate(paths.today, { state: suspended ? undefined : { focusNext: true } });
  };

  return (
    <div className={styles.page}>
      <PageHeader
        back={back}
        title={exercise.name}
        badge={badge}
        description={t.description(
          t.regions[exercise.region],
          t.difficulties[exercise.difficulty],
          detail.week,
          detail.weekDay,
        )}
      />
      <Body
        detail={detail}
        onComplete={() => {
          setRateOpen(true);
        }}
      />
      {detail.canMark ? (
        <HowWasItDialog exercise={detail} isOpen={rateOpen} onOpenChange={setRateOpen} onSaved={saved} />
      ) : null}
    </div>
  );
}
