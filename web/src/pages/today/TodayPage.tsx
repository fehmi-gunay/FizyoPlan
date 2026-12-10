import { useQuery } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  fetchToday,
  todayQueryKeys,
  type TodayActive,
  type TodayExercise,
  type TodayResponse,
  type TodaySuspended,
} from '../../api/today.ts';
import { Alert } from '../../components/Alert.tsx';
import { Badge, type BadgeVariant } from '../../components/Badge.tsx';
import { ButtonLink } from '../../components/Button.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { paths } from '../../routes.ts';
import { useSession } from '../../session/useSession.ts';
import { tr } from '../../strings/tr.ts';
import { dayInWeek, dayMonth, dayMonthWeekday, istanbulToday } from './dates.ts';
import { ExerciseCard, type ExerciseCardKind } from './ExerciseCard.tsx';
import { SusOfferSlot } from './SusOfferSlot.tsx';
import styles from './TodayPage.module.css';
import { WeekCard } from './WeekCard.tsx';

const t = tr.today;

function ExerciseList({ items, kindOf }: { items: readonly TodayExercise[]; kindOf: (e: TodayExercise) => ExerciseCardKind }) {
  return (
    <ul className={styles.list}>
      {items.map((exercise) => (
        <li key={exercise.id}>
          <ExerciseCard exercise={exercise} kind={kindOf(exercise)} />
        </li>
      ))}
    </ul>
  );
}

// Two columns from 56 em; below it "Bu hafta" comes first (ekranlar.md § 4.1). The main column is first in the
// document so a keyboard user reaches the exercises before the side card.
function TwoColumns({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className={styles.layout}>
      <div className={styles.main}>{main}</div>
      {side ? <div className={styles.side}>{side}</div> : null}
    </div>
  );
}

function ActiveBody({ data }: { data: TodayActive }) {
  const allDone = data.totalCount > 0 && data.nextPlanExerciseId === null && data.doneCount === data.totalCount;
  const kindOf = (exercise: TodayExercise): ExerciseCardKind => {
    if (exercise.locked) return 'locked';
    if (exercise.done) return 'done';
    return exercise.id === data.nextPlanExerciseId ? 'next' : 'pending';
  };
  return (
    <TwoColumns
      side={<WeekCard week={data.thisWeek} />}
      main={
        <>
          {data.isRestDay ? (
            <EmptyState icon="bedtime" title={t.rest.title} text={t.rest.text(data.tomorrowExerciseCount)} />
          ) : null}
          {allDone ? (
            <Alert tone="success" icon="check_circle" title={t.allDone.title}>
              {t.allDone.text(data.tomorrowExerciseCount)}
            </Alert>
          ) : null}
          {data.exercises.length > 0 ? (
            <section className={styles.section} aria-labelledby="today-exercises">
              <h2 id="today-exercises" className={styles.sectionTitle}>
                {t.exercises.title}
              </h2>
              <ExerciseList items={data.exercises} kindOf={kindOf} />
            </section>
          ) : null}
          {data.missedThisWeek.length > 0 ? (
            <section className={styles.section} aria-labelledby="today-missed">
              <h2 id="today-missed" className={styles.sectionTitle}>
                {t.exercises.missedTitle}
              </h2>
              <ExerciseList items={data.missedThisWeek} kindOf={() => 'missed'} />
            </section>
          ) : null}
          <SusOfferSlot visible={data.susOffer} />
        </>
      }
    />
  );
}

// "Köprü kurma için ağrıyı 7 olarak bildirdiniz. Güvenliğiniz için …" (K-13); the first crossed measure leads
function suspensionText(data: TodaySuspended): string {
  const s = data.suspension;
  const first = s.reasons[0];
  const lead = !first
    ? t.suspended.reasonUnknown(s.exerciseName)
    : first.measure === 'pain'
      ? t.suspended.reasonPain(s.exerciseName, first.value)
      : t.suspended.reasonDifficulty(s.exerciseName, first.value);
  return `${lead} ${t.suspended.body}`;
}

function badgeFor(data: TodayResponse): BadgeVariant | null {
  switch (data.state) {
    case 'pending_approval':
      return 'pendingApproval';
    case 'active':
      return 'active';
    case 'suspended':
      return 'suspended';
    case 'under_review':
      return 'underReview';
    case 'completed':
      return 'completed';
    default:
      return null;
  }
}

function descriptionFor(data: TodayResponse, firstName: string): string | undefined {
  if (data.state === 'no_survey') return t.welcome(firstName);
  if (data.state !== 'active') return undefined;
  const plan = t.planDay(data.week, dayInWeek(data.day));
  return data.isRestDay
    ? `${plan} · ${t.restDaySentence}`
    : `${plan} · ${t.progressSentence(data.doneCount, data.totalCount)}`;
}

function Body({ data }: { data: TodayResponse }) {
  switch (data.state) {
    case 'no_survey':
      return (
        <EmptyState
          icon="edit_note"
          title={t.noSurvey.title}
          text={t.noSurvey.text}
          action={<ButtonLink href={paths.survey}>{t.noSurvey.action}</ButtonLink>}
        />
      );
    case 'no_plan':
      return (
        <EmptyState
          icon="event_note"
          title={t.noPlan.title}
          text={t.noPlan.text}
          action={
            <div className={styles.actions}>
              <ButtonLink href={paths.planCreate}>{t.noPlan.action}</ButtonLink>
              <ButtonLink href={paths.survey} variant="text">
                {t.noPlan.updateSurvey}
              </ButtonLink>
            </div>
          }
        />
      );
    case 'pending_approval':
      return (
        <div className={styles.stack}>
          <Alert tone="info" title={t.pending.title}>
            {t.pending.text}
          </Alert>
          <div>
            <ButtonLink href={paths.planPreview}>{t.pending.action}</ButtonLink>
          </div>
        </div>
      );
    case 'under_review':
      return (
        <div className={styles.stack}>
          <Alert tone="info" icon="autorenew" title={t.underReview.title}>
            {t.underReview.text}
          </Alert>
          <div>
            <ButtonLink href={paths.planReassess}>{t.underReview.action}</ButtonLink>
          </div>
        </div>
      );
    case 'active':
      return <ActiveBody data={data} />;
    case 'suspended':
      return (
        <TwoColumns
          side={data.thisWeek ? <WeekCard week={data.thisWeek} /> : null}
          main={
            <>
              <Alert tone="danger" icon="pause_circle" title={t.suspended.title}>
                {suspensionText(data)}
              </Alert>
              <div>
                <ButtonLink href={data.surveyUpdated ? paths.planReassess : paths.planSuspended}>
                  {t.suspended.action}
                </ButtonLink>
              </div>
            </>
          }
        />
      );
    case 'completed': {
      const { plan, summary } = data;
      const text =
        plan.startDate && plan.endDate
          ? t.completed.text(
              `${dayMonth(plan.startDate)} – ${dayMonth(plan.endDate)}`,
              summary.doneCount,
              summary.totalCount,
              summary.percent,
            )
          : t.completed.textNoDates(summary.doneCount, summary.totalCount, summary.percent);
      return (
        <div className={styles.stack}>
          <Alert tone="success" icon="task_alt" title={t.completed.title}>
            {text}
          </Alert>
          <div className={styles.actions}>
            <ButtonLink href={paths.planCreate}>{t.completed.action}</ButtonLink>
            <ButtonLink href={paths.survey} variant="text">
              {t.completed.updateSurvey}
            </ButtonLink>
          </div>
          <SusOfferSlot visible={data.susOffer} />
        </div>
      );
    }
  }
}

function TodaySkeleton() {
  return (
    <Loading>
      <div className={styles.layout}>
        <div className={styles.main}>
          <Skeleton height="7rem" card />
          <Skeleton height="7rem" card />
          <Skeleton height="7rem" card />
        </div>
        <div className={styles.side}>
          <Skeleton height="12rem" card />
        </div>
      </div>
    </Loading>
  );
}

// EX-2 leaves `{ focusNext: true }` in the history state after a save (İP-23b): focus goes to the next card's "Başla"
function wantsFocusNext(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'focusNext' in state && state.focusNext === true;
}

// TD-1 "Bugün" (ekranlar.md § 4): one answer from GET /api/today decides which block is drawn (docs/api/today.md).
export function TodayPage() {
  const session = useSession();
  const query = useQuery({
    queryKey: todayQueryKeys.today,
    queryFn: ({ signal }) => fetchToday(signal),
  });
  const data = query.data;
  // The date comes from the answer; while loading or failed the browser clock gives it (TD-1l)
  const dateLabel = dayMonthWeekday(data?.date ?? istanbulToday());
  const badge = data ? badgeFor(data) : null;

  const loading = !data && !query.isError;

  // After "Kaydet" on EX-2 the page opens with focus on the next card's "Başla" (once: the flag is cleared)
  const location = useLocation();
  const navigate = useNavigate();
  const focusNext = wantsFocusNext(location.state);
  const hasData = Boolean(data);
  useEffect(() => {
    if (!focusNext || !hasData) return;
    document.querySelector<HTMLElement>('article[data-kind="next"] a')?.focus();
    void navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
  }, [focusNext, hasData, navigate, location.pathname, location.search]);

  return (
    <div className={styles.page}>
      {loading ? (
        // TD-1k: two skeleton lines in the place of the title; the h1 stays for screen readers
        <>
          <h1 className="visually-hidden">{t.title(dateLabel)}</h1>
          <div className={styles.headerSkeleton} aria-hidden="true">
            <Skeleton width="45%" height="2.25rem" />
            <Skeleton width="30%" height="1.5rem" />
          </div>
        </>
      ) : (
        <PageHeader
          title={t.title(dateLabel)}
          badge={badge ? <Badge variant={badge} /> : undefined}
          description={data ? descriptionFor(data, session.data?.user?.firstName ?? '') : undefined}
        />
      )}
      {data ? (
        <Body data={data} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <TodaySkeleton />
      )}
    </div>
  );
}
