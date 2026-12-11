import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useSearchParams } from 'react-router';
import { isApiError } from '../../api/client.ts';
import {
  fetchPlanReview,
  panelReviewQueryKeys,
  type DecisionEntry,
  type PlanDay,
  type PlanItem,
  type PlanReview,
  type PlanWeek,
} from '../../api/panel-review.ts';
import { Alert } from '../../components/Alert.tsx';
import { BackLink } from '../../components/BackLink.tsx';
import { ButtonLink } from '../../components/Button.tsx';
import { DayCard, DayCardList, type DayRow, type DayRowStatus } from '../../components/DayCard.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { DetailLayout, InfoCard } from '../../components/panel/DetailLayout.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { WeekSwitcher } from '../../components/WeekSwitcher.tsx';
import { commonStrings } from '../../strings/common.ts';
import { monthLocativeFor, panelReviewStrings } from '../../strings/panel-review.ts';
import { paths } from '../../routes.ts';
import { useSession } from '../../session/useSession.ts';
import { DecisionCard } from './DecisionCard.tsx';
import {
  dayOfInstant,
  formatDay,
  formatDayTitle,
  formatRange,
  formatRegions,
  formatWeekRange,
  parseDay,
  todayIstanbul,
} from './format.ts';
import styles from './PlanReviewPage.module.css';
import { PlanStatusBadge } from './StatusBadge.tsx';

const t = panelReviewStrings.panelReview.review;
const common = panelReviewStrings.panelReview;

// "6 Nisan'da": a day with the locative ending of its month
function dayWithLocative(day: string): string {
  const { month, date } = parseDay(day);
  return `${date} ${commonStrings.form.months[month]}${monthLocativeFor(month)}`;
}

function dose(item: PlanItem): string {
  // Only the measure the exercise has (KAPSAM § 6)
  if (item.reps !== null) return t.doseSetsReps(item.sets, item.reps);
  if (item.durationSeconds !== null) return t.doseSetsSeconds(item.sets, item.durationSeconds);
  return String(item.sets);
}

// Row state of the panel view (tasarim-dili.md § 7.25): a locked row (K-17) says so; a day not yet come has no state
function rowStatus(item: PlanItem, date: string | null, today: string): DayRowStatus {
  if (item.locked) return 'locked';
  if (item.done) return 'done';
  if (date === null || date > today) return null;
  return date === today ? 'waiting' : 'notDone';
}

function toRow(item: PlanItem, date: string | null, today: string): DayRow {
  return {
    id: String(item.planExerciseId),
    name: item.exercise.name,
    // DECISION: the API gives no body region per exercise — chose the exercise version over an empty second line
    // because it tells the expert which version the user got; KAPSAM silent
    region: t.exerciseVersion(item.exercise.version),
    status: rowStatus(item, date, today),
    detail: item.pain !== null && item.difficulty !== null ? t.painDifficulty(item.pain, item.difficulty) : undefined,
    dose: dose(item),
    note: item.note ?? undefined,
  };
}

function countable(day: PlanDay): PlanItem[] {
  return day.items.filter((item) => !item.locked);
}

function weekCounts(week: PlanWeek): { done: number; total: number } {
  const items = week.days.flatMap(countable);
  return { done: items.filter((item) => item.done).length, total: items.length };
}

// The week the page opens on (§ 7.29): this week of a running plan, the first of one awaiting approval, the last of a
// finished one
function defaultWeek(plan: PlanReview, today: string): number {
  if (!plan.startDate || !plan.endDate) return 1;
  if (today < plan.startDate) return 1;
  if (today > plan.endDate) return 4;
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${plan.startDate}T00:00:00Z`)) / 86_400_000);
  return Math.min(4, Math.floor(days / 7) + 1);
}

function PlanSkeleton() {
  return (
    <Loading>
      <div className={styles.skeleton}>
        <Skeleton width="30%" height="2.25rem" />
        <div className={styles.skeletonColumns}>
          <div className={styles.skeletonMain}>
            <Skeleton height="3.5rem" card />
            <Skeleton height="7.5rem" card />
            <Skeleton height="7.5rem" card />
            <Skeleton height="7.5rem" card />
          </div>
          <div className={styles.skeletonAside}>
            <Skeleton height="12rem" card />
            <Skeleton height="8rem" card />
            <Skeleton height="12rem" card />
          </div>
        </div>
      </div>
    </Loading>
  );
}

// The address the back link goes to: XP-1 with the filters it had (they ride in `geri`)
function backHref(from: string | null): string {
  return from !== null && from.startsWith('?') ? `${paths.panel.plans}${from}` : paths.panel.plans;
}

// XP-2 "Plan inceleme" (ekranlar.md § 21): one plan read without knowing the user (K-19), with the expert's decision.
export function PlanReviewPage() {
  const params = useParams();
  const planId = Number(params.planId);
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const role = useSession().data?.user?.role;
  const today = todayIstanbul();
  const validId = Number.isInteger(planId) && planId > 0;

  const plan = useQuery({
    queryKey: panelReviewQueryKeys.plan(planId),
    queryFn: ({ signal }) => fetchPlanReview(planId, signal),
    enabled: validId,
  });

  // The page opens with focus on its h1: it exists only after the plan arrived
  const focusedPlan = useRef<number | null>(null);
  useEffect(() => {
    if (!plan.data || focusedPlan.current === planId) return;
    focusedPlan.current = planId;
    const heading = document.querySelector<HTMLElement>('main h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [plan.data, planId]);

  const back = { label: t.back, href: backHref(searchParams.get('geri')) };

  // GE-2a: no such plan (also a deleted user's, K-22)
  const notFound = !validId || (plan.isError && isApiError(plan.error) && plan.error.code === 'ERR_NOT_FOUND');
  if (notFound) {
    return (
      <EmptyState
        headingLevel={1}
        icon="search_off"
        title={t.notFound.title}
        text={t.notFound.text}
        action={<ButtonLink href={back.href}>{t.notFound.action}</ButtonLink>}
      />
    );
  }

  if (!plan.data) {
    return (
      <div className={styles.page}>
        <BackLink href={back.href}>{back.label}</BackLink>
        {plan.isError ? <ErrorState error={plan.error} onRetry={() => void plan.refetch()} /> : <PlanSkeleton />}
      </div>
    );
  }

  const data = plan.data;
  const regionsText = formatRegions(data.regions);
  const description = data.startDate && data.endDate ? `${regionsText} · ${formatRange(data.startDate, data.endDate)}` : t.pendingDescription(regionsText);

  const requested = Number(searchParams.get('hafta'));
  const week = Number.isInteger(requested) && requested >= 1 && requested <= 4 ? requested : defaultWeek(data, today);
  const selected = data.weeks.find((entry) => entry.week === week) ?? data.weeks[0];
  const counts = selected ? weekCounts(selected) : { done: 0, total: 0 };
  const firstDate = selected?.days[0]?.date ?? null;
  const lastDate = selected?.days[selected.days.length - 1]?.date ?? null;

  function onWeekChange(next: number) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('hafta', String(next));
    setSearchParams(nextParams, { replace: true });
  }

  function onSaved(decisions: DecisionEntry[]) {
    queryClient.setQueryData<PlanReview>(panelReviewQueryKeys.plan(planId), (current) => (current ? { ...current, decisions } : current));
    // XP-1 shows each plan's latest decision: its lists are stale now
    void queryClient.invalidateQueries({ queryKey: [...panelReviewQueryKeys.all, 'list'] });
  }

  const suspension = data.suspension;
  const suspensionLines: string[] = [];
  if (suspension) {
    const dayText = dayWithLocative(suspension.day);
    if (suspension.pain >= suspension.painThreshold) {
      suspensionLines.push(t.suspendedBox.pain(dayText, suspension.exerciseName, suspension.pain, suspension.painThreshold));
    }
    if (suspension.difficulty >= suspension.difficultyThreshold) {
      suspensionLines.push(
        t.suspendedBox.difficulty(dayText, suspension.exerciseName, suspension.difficulty, suspension.difficultyThreshold),
      );
    }
    if (suspensionLines.length === 0) {
      suspensionLines.push(t.suspendedBox.pain(dayText, suspension.exerciseName, suspension.pain, suspension.painThreshold));
    }
  }

  const progress = data.progress;
  const survey = data.survey;
  const none = common.none;

  return (
    <div className={styles.page}>
      <PageHeader title={data.userCode} badge={<PlanStatusBadge status={data.status} />} description={description} back={back} />

      {data.status === 'suspended' && suspension ? (
        <Alert tone="danger" icon="pause_circle" title={t.suspendedBox.title}>
          {[...suspensionLines, t.suspendedBox.outro].join(' ')}
        </Alert>
      ) : null}
      {data.status === 'pending_approval' ? (
        <Alert tone="info" icon="info" title={t.pendingBox.title}>
          {t.pendingBox.text}
        </Alert>
      ) : null}

      <DetailLayout
        main={
          <section aria-labelledby="plan-section" className={styles.planSection}>
            <h2 id="plan-section" className={styles.sectionTitle}>
              {t.planSection}
            </h2>
            <WeekSwitcher
              value={week}
              onChange={onWeekChange}
              range={firstDate && lastDate ? formatWeekRange(firstDate, lastDate) : undefined}
              progress={firstDate ? t.weekProgress(counts.total, counts.done) : t.weekNotStarted}
            />
            <DayCardList label={t.dayCardsLabel(week)}>
              {selected?.days.map((day) => {
                const rows = day.items.map((item) => toRow(item, day.date, today));
                const counted = countable(day);
                const reached = day.date !== null && day.date <= today && counted.length > 0;
                return (
                  <DayCard
                    key={day.day}
                    title={day.date ? formatDayTitle(day.date) : t.dayLabel(day.day)}
                    counter={
                      reached
                        ? t.dayCounterDone(counted.filter((item) => item.done).length, counted.length)
                        : t.dayCounterPlanned(day.items.length)
                    }
                    rows={rows}
                    isToday={day.date === today}
                    isRest={day.items.length === 0}
                  />
                );
              })}
            </DayCardList>
          </section>
        }
        aside={
          <>
            <DecisionCard
              // A different plan starts a fresh card (form state never carries over)
              key={data.planId}
              planId={data.planId}
              decisions={data.decisions}
              canDecide={role === 'expert'}
              onSaved={onSaved}
            />
            <InfoCard
              title={t.planCard.title}
              items={[
                { label: t.planCard.status, value: <PlanStatusBadge status={data.status} /> },
                {
                  label: t.planCard.dates,
                  value: data.startDate && data.endDate ? formatRange(data.startDate, data.endDate) : t.planCard.datesPending,
                },
                {
                  label: t.planCard.progress,
                  value: progress ? t.planCard.progressValue(progress.done, progress.total, progress.percent) : panelReviewStrings.panelReview.plans.notStarted,
                },
                { label: t.planCard.lastMarked, value: data.lastMarkedAt ? formatDay(dayOfInstant(data.lastMarkedAt)) : none },
              ]}
            />
            <InfoCard
              title={t.surveyCard.title}
              items={[
                { label: t.surveyCard.savedAt, value: formatDay(dayOfInstant(survey.savedAt)) },
                { label: t.surveyCard.age, value: String(survey.age) },
                { label: t.surveyCard.height, value: t.surveyCard.cm(survey.heightCm) },
                { label: t.surveyCard.weight, value: t.surveyCard.kg(survey.weightKg) },
                { label: t.surveyCard.activity, value: common.activity[survey.activityLevel] },
                { label: t.surveyCard.regions, value: formatRegions(survey.painRegions) },
                {
                  label: t.surveyCard.chronic,
                  // Expert-list labels are content from the database, shown as given
                  value: survey.chronicConditions.length > 0 ? survey.chronicConditions.map((entry) => entry.label).join(', ') : none,
                },
                {
                  label: t.surveyCard.redFlags,
                  value: survey.redFlags.length > 0 ? survey.redFlags.map((entry) => entry.label).join(', ') : none,
                },
                { label: t.surveyCard.surgery, value: survey.recentSurgery ? common.yes : common.no },
                { label: t.surveyCard.trauma, value: survey.traumaHistory ? common.yes : common.no },
              ]}
            />
          </>
        }
      />
    </div>
  );
}
