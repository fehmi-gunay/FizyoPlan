import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { isApiError } from '../../api/client.ts';
import { messageForError } from '../../api/errorMessages.ts';
import { useApprovePlan, usePendingPlan, useRejectPlan, type PlanDetail } from '../../api/plan.ts';
import { Alert } from '../../components/Alert.tsx';
import { Badge } from '../../components/Badge.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { DayCard, DayCardList, type DayRow } from '../../components/DayCard.tsx';
import { Dialog } from '../../components/Dialog.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { toast } from '../../components/toastQueue.ts';
import { WeekSwitcher } from '../../components/WeekSwitcher.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import styles from './Plan.module.css';
import {
  exercisesPerDay,
  formatDayTitle,
  formatDose,
  formatLongDate,
  formatRegions,
  planSpan,
  regionName,
  trainingDaysPerWeek,
} from './planFormat.ts';

const t = tr.newPlan.preview;

const WEEK_PARAM = 'hafta';
const WEEKS = 4;

// PL-4 "Plan önizleme ve onay" (ekranlar.md § 9). K-11: only a plan waiting for approval can be approved or rejected.
export function PlanPreviewPage() {
  const pending = usePendingPlan();

  if (pending.isPending) {
    return (
      <div className={styles.wide}>
        <Loading>
          <div className={styles.skeleton}>
            <Skeleton width="45%" height="2.25rem" />
            <Skeleton height="7.5rem" card />
            <Skeleton height="3rem" card />
            <Skeleton height="7.5rem" card />
            <Skeleton height="7.5rem" card />
          </div>
        </Loading>
      </div>
    );
  }
  if (pending.isError) {
    return (
      <div className={styles.narrow}>
        <ErrorState error={pending.error} onRetry={() => void pending.refetch()} />
      </div>
    );
  }
  // `{ plan: null }`: decided in another tab, or nothing was ever waiting
  if (!pending.data.plan) return <PlanGone />;
  return <PlanPreview plan={pending.data.plan} />;
}

// "Bu plan artık onay beklemiyor." (ekranlar.md § 9.1)
function PlanGone() {
  return (
    <div className={styles.narrow}>
      <Alert tone="warning" title={t.gone.title}>
        {t.gone.text}
      </Alert>
      <div className={`${styles.actions} ${styles.actionsStart}`}>
        <ButtonLink href={paths.today}>{t.backToToday}</ButtonLink>
      </div>
    </div>
  );
}

function weekFromParam(value: string | null): number {
  const week = Number(value);
  return Number.isInteger(week) && week >= 1 && week <= WEEKS ? week : 1;
}

function PlanPreview({ plan }: { plan: PlanDetail }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const week = weekFromParam(params.get(WEEK_PARAM));
  const [rejectOpen, setRejectOpen] = useState(false);
  const [gone, setGone] = useState(false);
  const approve = useApprovePlan();
  const reject = useRejectPlan();

  const deciding = approve.isPending || reject.isPending;
  const decisionError = approve.error ?? reject.error;

  // Another tab decided already: the plan is not waiting any more (K-11 ERR_INVALID_STATE)
  const handleError = (error: unknown) => {
    setRejectOpen(false);
    if (isApiError(error) && error.code === 'ERR_INVALID_STATE') setGone(true);
  };

  const onApprove = () => {
    approve.mutate(plan.id, {
      onSuccess: () => {
        // TD-1j: "Planınız başladı." on the start page
        toast(t.approved);
        void navigate(paths.today);
      },
      onError: handleError,
    });
  };

  const onReject = () => {
    reject.mutate(plan.id, {
      onSuccess: () => {
        // TD-1c: "Plan reddedildi."
        setRejectOpen(false);
        toast(t.rejected);
        void navigate(paths.today);
      },
      onError: handleError,
    });
  };

  if (gone) return <PlanGone />;

  const { first, last } = planSpan(plan);
  const selected = plan.weeks.find((w) => w.week === week) ?? plan.weeks[0];
  const facts = [
    { value: t.weeksValue, label: t.weeksLabel },
    { value: trainingDaysPerWeek(plan), label: t.perWeekLabel },
    { value: exercisesPerDay(plan), label: t.perDayLabel },
    { value: formatRegions(plan), label: t.regionsLabel },
  ];

  return (
    <div className={styles.wide}>
      <PageHeader
        title={t.title}
        badge={<Badge variant="pendingApproval" />}
        description={t.description(formatLongDate(first), formatLongDate(last))}
      />
      <Card>
        <ul className={styles.summary} aria-label={t.summaryLabel}>
          {facts.map((fact) => (
            <li key={fact.label} className={styles.fact}>
              <span className={styles.factValue}>{fact.value}</span>
              <span className={styles.factLabel}>{fact.label}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Alert tone="info" title={t.infoTitle}>
        {t.infoText}
      </Alert>
      <WeekSwitcher
        value={week}
        onChange={(next) => {
          // The week sits in the address; no scroll, focus stays on the segment
          setParams({ [WEEK_PARAM]: String(next) }, { replace: true, preventScrollReset: true });
        }}
        weeks={plan.weeks.length || WEEKS}
      />
      <DayCardList label={t.daysLabel(week)}>
        {selected?.days.map((day) => {
          const rows: DayRow[] = day.exercises.map((exercise) => ({
            id: String(exercise.id),
            name: exercise.name,
            region: regionName(exercise.region),
            status: null,
            dose: formatDose(exercise),
          }));
          return (
            <DayCard
              key={day.date}
              title={formatDayTitle(day.date)}
              counter={t.exerciseCount(day.exercises.length)}
              rows={rows}
              isRest={day.exercises.length === 0}
            />
          );
        })}
      </DayCardList>
      {decisionError ? (
        <Alert tone="danger" title={messageForError(decisionError).title} announce>
          {messageForError(decisionError).text}
        </Alert>
      ) : null}
      <div className={`${styles.actions} ${styles.actionsDecision}`}>
        <Button onPress={onApprove} isPending={approve.isPending} pendingText={t.approving} isDisabled={reject.isPending}>
          {t.approve}
        </Button>
        <Button variant="outline" onPress={() => setRejectOpen(true)} isDisabled={deciding}>
          {t.reject}
        </Button>
      </div>
      <RejectDialog
        isOpen={rejectOpen}
        onOpenChange={setRejectOpen}
        onConfirm={onReject}
        isPending={reject.isPending}
      />
    </div>
  );
}

// PL-4b (tasarim-dili.md § 7.15): "Vazgeç" takes focus first, so Enter never rejects by accident
function RejectDialog(props: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending: boolean;
}) {
  const d = tr.newPlan.rejectDialog;
  return (
    <Dialog
      isOpen={props.isOpen}
      onOpenChange={props.onOpenChange}
      title={d.title}
      actions={
        <>
          <Button variant="text" autoFocus isDisabled={props.isPending} onPress={() => props.onOpenChange(false)}>
            {d.cancel}
          </Button>
          <Button variant="danger" isPending={props.isPending} pendingText={d.confirming} onPress={props.onConfirm}>
            {d.confirm}
          </Button>
        </>
      }
    >
      <p className={styles.dialogText}>{d.text}</p>
    </Dialog>
  );
}
