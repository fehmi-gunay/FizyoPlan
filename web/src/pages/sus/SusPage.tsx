import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { messageForError } from '../../api/errorMessages.ts';
import { isApiError } from '../../api/client.ts';
import { profileQueryKeys } from '../../api/profile.ts';
import {
  fetchSusStatus,
  snoozeSus,
  submitSusAnswers,
  SUS_ITEM_COUNT,
  susQueryKeys,
  type SusStatus,
} from '../../api/sus.ts';
import { todayQueryKeys, type TodayResponse } from '../../api/today.ts';
import { Alert } from '../../components/Alert.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { RatingScale } from '../../components/RatingScale.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { toast } from '../../components/toastQueue.ts';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { formatInstantDateAt } from '../profile/format.ts';
import styles from './Sus.module.css';

const t = tr.sus;

type Answers = (number | null)[];

// Where the user came from (TD-1 or ST-1) is the page before in the history; a page opened by address has none and
// goes to TD-1. DECISION: "return to the page it was opened from" (ekranlar.md § 31.1) — chose the history entry
// before over a `from` parameter because the Profile link is not this package's and sends none; KAPSAM silent.
function useLeave(): () => void {
  const navigate = useNavigate();
  const location = useLocation();
  return () => {
    if (location.key !== 'default') void navigate(-1);
    else void navigate(paths.today, { replace: true });
  };
}

function itemCardId(index: number): string {
  return `sus-item-${index + 1}`;
}

function focusItem(index: number): void {
  const card = document.getElementById(itemCardId(index));
  const input = card?.querySelector<HTMLElement>('input[type="radio"]');
  if (input) {
    input.focus();
    card?.scrollIntoView?.({ block: 'center' });
  }
}

// SU-1a to SU-1c: the ten items, "Sonra" and "Gönder"
function SusForm() {
  const queryClient = useQueryClient();
  const leave = useLeave();
  const [answers, setAnswers] = useState<Answers>(() => Array.from({ length: SUS_ITEM_COUNT }, () => null));
  // Number of failed "Gönder" presses: the missing items show their error from the first one on, and the summary
  // takes focus each time
  const [failedSubmits, setFailedSubmits] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const focusedKey = useRef(0);
  const itemsId = useId();

  const missing = answers.flatMap((value, index) => (value === null ? [index] : []));
  const showMissing = failedSubmits > 0;
  const summaryVisible = showMissing && missing.length > 0;

  useEffect(() => {
    if (failedSubmits > 0 && summaryVisible && focusedKey.current !== failedSubmits) {
      focusedKey.current = failedSubmits;
      summaryRef.current?.focus();
    }
  }, [failedSubmits, summaryVisible]);

  const send = useMutation({
    mutationFn: () => submitSusAnswers(answers.map((value) => value ?? 0)),
    onSuccess: ({ answeredAt }) => {
      // The user never sees the score (K-21): the status only says "answered"
      queryClient.setQueryData<SusStatus>(susQueryKeys.status, { status: 'answered', snoozedUntil: null, answeredAt });
      queryClient.setQueryData<TodayResponse>(todayQueryKeys.today, (data) => (data ? { ...data, susOffer: false } : data));
      void queryClient.invalidateQueries({ queryKey: profileQueryKeys.profile });
      toast(t.toasts.thanks);
      leave();
    },
    onError: (error) => {
      // Already answered or not offered: the status page tells the real state
      if (isApiError(error) && error.code === 'ERR_INVALID_STATE') {
        void queryClient.invalidateQueries({ queryKey: susQueryKeys.status });
      }
    },
  });

  const later = useMutation({
    mutationFn: snoozeSus,
    onSuccess: () => {
      queryClient.setQueryData<TodayResponse>(todayQueryKeys.today, (data) => (data ? { ...data, susOffer: false } : data));
      void queryClient.invalidateQueries({ queryKey: susQueryKeys.status });
      void queryClient.invalidateQueries({ queryKey: profileQueryKeys.profile });
      // "Sonra" asks nothing and keeps nothing of the choices (ekranlar.md § 31.1)
      toast(t.toasts.later);
      leave();
    },
    onError: (error) => {
      if (isApiError(error) && error.code === 'ERR_INVALID_STATE') {
        void queryClient.invalidateQueries({ queryKey: susQueryKeys.status });
      }
    },
  });

  const choose = (index: number, value: number) => {
    setAnswers((current) => current.map((old, i) => (i === index ? value : old)));
  };

  const submit = () => {
    if (missing.length > 0) {
      setFailedSubmits((count) => count + 1);
      return;
    }
    send.mutate();
  };

  const actionError = send.isError ? send.error : later.isError ? later.error : null;
  const busy = send.isPending || later.isPending;

  return (
    <form
      className={styles.stack}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <p className={styles.intro}>{t.intro}</p>
      {summaryVisible ? (
        <Alert tone="danger" title={t.summaryTitle(missing.length)} announce focusRef={summaryRef}>
          <ul className={styles.summaryList}>
            {missing.map((index) => (
              <li key={index}>
                <a
                  href={`#${itemCardId(index)}`}
                  className={styles.summaryLink}
                  onClick={(event) => {
                    event.preventDefault();
                    focusItem(index);
                  }}
                >
                  {t.summaryLink(index + 1)}
                </a>
              </li>
            ))}
          </ul>
        </Alert>
      ) : null}
      <ol className={styles.items} aria-label={t.listLabel}>
        {t.items.map((text, index) => {
          const invalid = showMissing && answers[index] === null;
          const textId = `${itemsId}-${index}`;
          return (
            <li key={text} id={itemCardId(index)} className={invalid ? `${styles.item} ${styles.itemInvalid}` : styles.item}>
              <p id={textId} className={styles.itemText}>
                {t.itemText(index + 1, text)}
              </p>
              <RatingScale
                labelledBy={textId}
                min={1}
                max={5}
                value={answers[index] ?? null}
                onChange={(value) => choose(index, value)}
                minText={t.scale.min}
                maxText={t.scale.max}
                optionLabel={t.scale.optionLabel}
                error={invalid ? t.scale.missing : undefined}
              />
            </li>
          );
        })}
      </ol>
      {actionError ? (
        <Alert tone="danger" icon="error" title={messageForError(actionError).title} announce>
          {messageForError(actionError).text}
        </Alert>
      ) : null}
      <div className={styles.actions}>
        <Button variant="text" isDisabled={busy} isPending={later.isPending} onPress={() => later.mutate()}>
          {t.actions.later}
        </Button>
        <Button type="submit" isDisabled={later.isPending} isPending={send.isPending} pendingText={t.actions.sending}>
          {t.actions.send}
        </Button>
      </div>
    </form>
  );
}

// SU-1d: the survey was answered once; the title and the text stay, the items do not
function Answered({ answeredAt }: { answeredAt: string | null }) {
  return (
    <div className={styles.stack}>
      <Alert
        tone="success"
        icon="check_circle"
        title={answeredAt ? t.answered.title(formatInstantDateAt(answeredAt)) : t.answered.titleNoDate}
      >
        {t.answered.text}
      </Alert>
      <div className={styles.back}>
        <ButtonLink variant="outline" href={paths.today}>
          {t.actions.backToToday}
        </ButtonLink>
      </div>
    </div>
  );
}

// An address opened before the offer: an info box and a way back
function NotOpened() {
  return (
    <div className={styles.stack}>
      <Alert tone="info" title={t.notOpened.title}>
        {t.notOpened.text}
      </Alert>
      <div className={styles.back}>
        <ButtonLink variant="outline" href={paths.today}>
          {t.actions.backToToday}
        </ButtonLink>
      </div>
    </div>
  );
}

function SusSkeleton() {
  return (
    <Loading>
      <div className={styles.stack}>
        <Skeleton height="3rem" />
        <Skeleton height="7rem" card />
        <Skeleton height="7rem" card />
        <Skeleton height="7rem" card />
      </div>
    </Loading>
  );
}

// SU-1 "Kullanılabilirlik anketi" (ekranlar.md § 31): the status of the offer decides what is drawn (docs/api/sus.md).
// The page title and the description stay in every state; the score is never on this page (K-21).
export function SusPage() {
  const query = useQuery({
    queryKey: susQueryKeys.status,
    queryFn: ({ signal }) => fetchSusStatus(signal),
    // The status is read when the page opens: a postponed or answered survey must not show a stale form
    staleTime: 0,
  });
  const data = query.data;

  return (
    <div className={styles.page}>
      <PageHeader title={t.title} description={t.description} />
      {data ? (
        data.status === 'answered' ? (
          <Answered answeredAt={data.answeredAt} />
        ) : data.status === 'not_offered' ? (
          <NotOpened />
        ) : (
          <SusForm />
        )
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <SusSkeleton />
      )}
    </div>
  );
}
