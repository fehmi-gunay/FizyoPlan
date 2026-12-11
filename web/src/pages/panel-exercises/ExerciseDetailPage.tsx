import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { isApiError } from '../../api/client.ts';
import { messageForError } from '../../api/errorMessages.ts';
import {
  approveExercise,
  exerciseQueryKeys,
  fetchExercise,
  removeExerciseApproval,
  type Exercise,
} from '../../api/panel-exercises.ts';
import { Alert } from '../../components/Alert.tsx';
import { BackLink } from '../../components/BackLink.tsx';
import { Badge } from '../../components/Badge.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { Dialog } from '../../components/Dialog.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { DetailLayout, InfoCard, type InfoItem } from '../../components/panel/DetailLayout.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { TextLink } from '../../components/TextLink.tsx';
import { toast } from '../../components/toastQueue.ts';
import { useSession } from '../../session/useSession.ts';
import { tr } from '../../strings/tr.ts';
import { detailAddress, editAddress, parseId } from './addresses.ts';
import styles from './ExerciseDetailPage.module.css';
import { ExerciseVideo } from './ExerciseVideo.tsx';
import { formatDate, totalActivePlans } from './format.ts';
import { listHref } from './listMemory.ts';
import { ErrorKind, type ActionError } from './detailTypes.ts';

const t = tr.panelExercises;
const d = t.detail;

function stepsOf(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

// "5 aktif plan onaylı 3. sürümle sürüyor." for every version the plans still use
function pendingText(exercise: Exercise, adminNote: boolean): string {
  const parts: string[] = [d.pendingBox.text];
  if (exercise.lastApproved) {
    for (const entry of exercise.activePlans) parts.push(d.pendingBox.plansOnVersion(entry.count, entry.version));
  }
  if (adminNote) parts.push(d.pendingBox.adminOnly);
  return parts.join(' ');
}

function activePlansValue(exercise: Exercise): string {
  const card = d.approvalCard;
  if (exercise.activePlans.length === 0) return d.none;
  const total = totalActivePlans(exercise);
  if (exercise.approval.approvalRemoved) return card.plansLocked(total);
  if (exercise.activePlans.every((entry) => entry.version === exercise.version)) return card.plans(total);
  return exercise.activePlans.map((entry) => card.plansOfVersion(entry.count, entry.version)).join(', ');
}

function infoItems(exercise: Exercise): InfoItem[] {
  const info = d.info;
  const items: (InfoItem | null)[] = [
    { label: info.region, value: t.regions[exercise.region] },
    { label: info.difficulty, value: t.difficulties[exercise.difficulty] },
    { label: info.measure, value: t.measures[exercise.measure] },
    { label: info.sets, value: d.range(exercise.sets.min, exercise.sets.max) },
    // Only the measure the exercise has (ekranlar.md § 15.1); a null range is never printed
    exercise.measure === 'reps'
      ? exercise.reps
        ? { label: info.reps, value: d.range(exercise.reps.min, exercise.reps.max) }
        : null
      : exercise.duration
        ? { label: info.duration, value: `${d.range(exercise.duration.min, exercise.duration.max)} ${t.seconds}` }
        : null,
    {
      label: info.contraindications,
      value: exercise.contraindications.length > 0 ? exercise.contraindications.map((item) => item.label).join(', ') : d.none,
    },
  ];
  return items.filter((item): item is InfoItem => item !== null);
}

function approvalItems(exercise: Exercise): InfoItem[] {
  const card = d.approvalCard;
  const { approval, lastApproved } = exercise;
  const items: InfoItem[] = [
    {
      label: card.status,
      value: approval.approved ? card.approved : approval.approvalRemoved ? card.removed : card.pending,
    },
  ];
  if (approval.approvedBy || approval.approvedAt) {
    items.push({ label: card.approver, value: approval.approvedBy?.displayName ?? d.none });
    items.push({ label: card.approvedAt, value: approval.approvedAt ? formatDate(approval.approvedAt) : d.none });
  } else if (lastApproved) {
    const parts = [String(lastApproved.version)];
    if (lastApproved.approvedBy) parts.push(lastApproved.approvedBy.displayName);
    if (lastApproved.approvedAt) parts.push(formatDate(lastApproved.approvedAt));
    items.push({ label: card.lastApproved, value: parts.join(' · ') });
  }
  items.push({ label: card.version, value: String(exercise.version) });
  items.push({ label: card.activePlans, value: activePlansValue(exercise) });
  return items;
}

// XP-7 "Egzersiz ayrıntısı" (ekranlar.md § 15). K-16: approval is the expert's alone; K-17: removing it locks the plans.
export function ExerciseDetailPage() {
  const params = useParams();
  const id = parseId(params.exerciseId);
  const [search] = useSearchParams();
  const requested = parseId(search.get('version') ?? undefined) ?? undefined;
  const queryClient = useQueryClient();
  const role = useSession().data?.user?.role;
  const isExpert = role === 'expert';

  const query = useQuery({
    queryKey: exerciseQueryKeys.detail(id ?? 0, requested),
    queryFn: ({ signal }) => fetchExercise(id ?? 0, requested, signal),
    enabled: id !== null,
  });

  const [removeOpen, setRemoveOpen] = useState(false);
  const [actionError, setActionError] = useState<ActionError | null>(null);
  // After a decision the pressed button is gone: focus goes to the title (ekranlar.md § 15.1)
  const [focusTick, setFocusTick] = useState(0);
  useEffect(() => {
    if (focusTick === 0) return;
    const frame = requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('main h1');
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusTick]);

  function resync() {
    if (id === null) return;
    void queryClient.invalidateQueries({ queryKey: exerciseQueryKeys.details(id) });
  }

  function decided(next: Exercise, message: string) {
    if (id === null) return;
    queryClient.setQueryData(exerciseQueryKeys.detail(id, requested), next);
    void queryClient.invalidateQueries({ queryKey: exerciseQueryKeys.details(id), refetchType: 'none' });
    void queryClient.invalidateQueries({ queryKey: exerciseQueryKeys.lists });
    setActionError(null);
    toast(message);
    setFocusTick((tick) => tick + 1);
  }

  function failed(error: unknown) {
    resync();
    if (isApiError(error) && error.code === 'ERR_VERSION_CONFLICT') {
      setActionError({ kind: ErrorKind.Conflict });
    } else {
      setActionError({ kind: ErrorKind.Other, error });
    }
  }

  const approve = useMutation({
    mutationFn: (exercise: Exercise) => approveExercise(exercise.id, exercise.currentVersion),
    onSuccess: (next) => decided(next, d.toastApproved),
    onError: failed,
  });
  const removeApproval = useMutation({
    mutationFn: (exercise: Exercise) => removeExerciseApproval(exercise.id),
    onSuccess: (next) => decided(next, d.toastRemoved),
    onError: failed,
  });

  const back = { label: d.back, href: listHref() };

  // GE-2a: no such exercise (a bad address, or the API says so)
  const notFound = id === null || (query.isError && isApiError(query.error) && query.error.code === 'ERR_NOT_FOUND');
  if (notFound) {
    return (
      <EmptyState
        headingLevel={1}
        icon="search_off"
        title={tr.ge2.notFound.title}
        text={tr.ge2.notFound.text}
        action={<ButtonLink href={listHref()}>{d.backToList}</ButtonLink>}
      />
    );
  }

  const exercise = query.data;
  if (!exercise) {
    return (
      <div className={styles.page}>
        {query.isError ? (
          <>
            <BackLink href={back.href}>{back.label}</BackLink>
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </>
        ) : (
          <>
            <BackLink href={back.href}>{back.label}</BackLink>
            <Loading>
              <div className={styles.skeleton}>
                <Skeleton width="45%" height="2.25rem" />
                <Skeleton width="30%" height="1rem" />
                <Skeleton height="14rem" card />
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} height="1rem" />
                ))}
                <Skeleton height="9rem" card />
                <Skeleton height="9rem" card />
              </div>
            </Loading>
          </>
        )}
      </div>
    );
  }

  const isCurrent = exercise.version === exercise.currentVersion;
  const { approval } = exercise;
  const canApprove = isExpert && isCurrent && !approval.approved;
  // DECISION: "Onayı kaldır" is also offered while a newer version awaits approval and an older one was approved
  // (docs/api/panel-exercises.md, lead decision)
  const canRemove = isExpert && isCurrent && !approval.approvalRemoved && (approval.approved || exercise.lastApproved !== null);
  const totalPlans = totalActivePlans(exercise);
  const steps = stepsOf(exercise.steps);

  const actions = isCurrent ? (
    <div className={styles.actions}>
      {canApprove ? (
        <Button
          icon="verified"
          isPending={approve.isPending}
          pendingText={d.approving}
          onPress={() => approve.mutate(exercise)}
        >
          {d.approve}
        </Button>
      ) : null}
      <ButtonLink variant="outline" icon="edit" href={editAddress(exercise.id)}>
        {d.edit}
      </ButtonLink>
      {canRemove ? (
        <Button
          variant="outline"
          isPending={removeApproval.isPending}
          pendingText={d.removing}
          onPress={() => setRemoveOpen(true)}
        >
          {d.removeApproval}
        </Button>
      ) : null}
    </div>
  ) : undefined;

  let statusBox = null;
  if (!isCurrent) {
    statusBox = (
      <Alert tone="info" title={d.olderBox.title(exercise.version)}>
        <p>{d.olderBox.text(exercise.currentVersion)}</p>
        <p>
          <TextLink href={detailAddress(exercise.id)}>{d.olderBox.link}</TextLink>
        </p>
      </Alert>
    );
  } else if (approval.approvalRemoved) {
    statusBox = (
      <Alert tone="warning" icon="lock" title={d.removedBox.title}>
        {[totalPlans > 0 ? d.removedBox.textWithPlans(totalPlans) : d.removedBox.text, !isExpert ? d.pendingBox.adminOnly : '']
          .filter(Boolean)
          .join(' ')}
      </Alert>
    );
  } else if (!approval.approved) {
    statusBox = (
      <Alert tone="warning" icon="pending" title={d.pendingBox.title}>
        {pendingText(exercise, !isExpert)}
      </Alert>
    );
  }

  const errorMessage =
    actionError?.kind === ErrorKind.Other ? messageForError(actionError.error) : null;

  return (
    <div className={styles.page}>
      <PageHeader
        title={exercise.name}
        badge={<Badge variant={approval.approved ? 'verified' : 'expertPending'} />}
        description={t.meta(t.regions[exercise.region], t.difficulties[exercise.difficulty], exercise.version)}
        action={actions}
        back={back}
      />
      {statusBox}
      {actionError?.kind === ErrorKind.Conflict ? (
        <Alert tone="warning" title={d.approveConflict.title} announce>
          {d.approveConflict.text}
        </Alert>
      ) : null}
      {errorMessage ? (
        <Alert tone="danger" title={errorMessage.title} announce>
          {errorMessage.text}
        </Alert>
      ) : null}
      <DetailLayout
        main={
          <>
            <p className={styles.description}>{exercise.description}</p>
            <ExerciseVideo src={exercise.videoUrl} name={exercise.name} />
            <section aria-labelledby="exercise-steps" className={styles.steps}>
              <h2 id="exercise-steps" className={styles.stepsTitle}>
                {d.howTo}
              </h2>
              <ol className={styles.stepList}>
                {steps.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </section>
          </>
        }
        aside={
          <>
            <InfoCard title={d.infoTitle} items={infoItems(exercise)} />
            <InfoCard title={d.approvalTitle} items={approvalItems(exercise)} />
          </>
        }
      />
      <Dialog
        isOpen={removeOpen}
        onOpenChange={setRemoveOpen}
        title={d.removeDialog.title}
        actions={
          <>
            <Button variant="text" onPress={() => setRemoveOpen(false)}>
              {d.removeDialog.cancel}
            </Button>
            <Button
              onPress={() => {
                setRemoveOpen(false);
                removeApproval.mutate(exercise);
              }}
            >
              {d.removeDialog.confirm}
            </Button>
          </>
        }
      >
        <p>{d.removeDialog.text(exercise.name, totalPlans)}</p>
      </Dialog>
    </div>
  );
}
