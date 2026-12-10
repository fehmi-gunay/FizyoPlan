import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { isApiError } from '../../api/client.ts';
import { useQueryClient } from '@tanstack/react-query';
import { fetchPendingPlan, planQueryKeys, usePendingPlan, useRequestPlan } from '../../api/plan.ts';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { useDelayedVisible } from '../../lib/useDelayedVisible.ts';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import styles from './Plan.module.css';
import { markEntryUsed, mayStartByItself } from './planEntry.ts';
import { FailedResult, RiskResult } from './PlanResults.tsx';
import { useFocusHeading } from './usePlanFocus.ts';

const t = tr.newPlan.creating;

// The second line shows after 10 seconds (tasarim-dili.md § 7.21)
const LONG_WAIT_MS = 10_000;

// PL-1a waiting, PL-1b after 10 seconds. `role="status"` announces the second line when it appears. Its own component, so
// the 10 seconds start again after "Tekrar dene".
function Waiting({ isPending }: { isPending: boolean }) {
  const showLong = useDelayedVisible(LONG_WAIT_MS);
  return (
    <div className={styles.waiting} role="status" aria-live="polite" aria-busy={isPending}>
      <span className={styles.spinner} aria-hidden="true" />
      <h1 className={styles.waitTitle}>{t.title}</h1>
      <p className={styles.waitText}>{t.text}</p>
      {showLong ? <p className={styles.waitLong}>{t.long}</p> : null}
    </div>
  );
}

// PL-1 entry frame: the address was opened by a reload, a back step or a typed address, so no request is sent by itself.
// If a plan already waits for approval, PL-4 is the right page.
function Entry({ onStart }: { onStart: () => void }) {
  const navigate = useNavigate();
  const pending = usePendingPlan();
  const waits = Boolean(pending.data?.plan);
  useEffect(() => {
    if (waits) void navigate(paths.planPreview, { replace: true });
  }, [waits, navigate]);
  const e = tr.newPlan.entry;
  return (
    <div className={styles.narrow}>
      <PageHeader title={e.title} description={e.text} />
      <div className={`${styles.actions} ${styles.actionsStart}`}>
        <Button onPress={onStart}>{e.start}</Button>
        <ButtonLink variant="text" href={paths.today}>
          {e.backToToday}
        </ButtonLink>
      </div>
    </div>
  );
}

// PL-1 "Plan hazırlanıyor" and, in place, its results PL-2 (risk) and PL-3 (could not be made).
// The request (K-5, up to 30 s) is sent when the page is entered by navigating inside the app ("Plan oluştur" buttons)
// or by the entry frame's button; a reload, back/forward or bookmark never sends it again (see planEntry.ts).
// There is no cancel button: the server work is not cut. A created plan goes on to PL-4.
export function PlanCreatePage() {
  const request = useRequestPlan();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const entryKey = useLocation().key;
  const started = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const { mutate, reset, data, error, isPending, isIdle } = request;
  // Read once at entry: marking the entry as used must not flip the view
  const [byItself] = useState(() => mayStartByItself(entryKey));

  const start = () => {
    if (started.current) return;
    started.current = true;
    markEntryUsed(entryKey);
    mutate();
  };

  useEffect(() => {
    if (byItself) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once at entry; `start` is guarded by a ref
  }, []);

  const created = data?.outcome === 'created';
  // DECISION: ERR_INVALID_STATE (K-9: an open plan exists, e.g. the request was sent from another tab) — chose
  // sending the user to PL-4 over an error block because PL-4 shows the waiting plan, or its own "Bu plan artık onay
  // beklemiyor." box with a way back to Today; KAPSAM silent.
  // DECISION: ERR_INVALID_STATE with an ACTIVE plan (no pending one) — chose Today over the PL-4 box because "Bu plan
  // artık onay beklemiyor." would mislead there; the pending plan is checked first; KAPSAM silent.
  const openPlanExists = isApiError(error) && error.code === 'ERR_INVALID_STATE';
  useEffect(() => {
    if (created) {
      void navigate(paths.planPreview, { replace: true });
      return;
    }
    if (!openPlanExists) return;
    let cancelled = false;
    const go = (pending: boolean) => {
      if (!cancelled) void navigate(pending ? paths.planPreview : paths.today, { replace: true });
    };
    queryClient
      .fetchQuery({ queryKey: planQueryKeys.pending, queryFn: ({ signal }) => fetchPendingPlan(signal), staleTime: 0 })
      .then((r) => go(Boolean(r.plan)))
      .catch(() => go(true));
    return () => {
      cancelled = true;
    };
  }, [created, openPlanExists, navigate, queryClient]);

  const retry = () => {
    reset();
    mutate();
  };

  const hasResult = (data?.outcome === 'risky' || error !== null) && !openPlanExists;
  useFocusHeading(root, hasResult);

  if (data?.outcome === 'risky') {
    return (
      <div ref={root}>
        <RiskResult reasons={data.reasons} />
      </div>
    );
  }
  if (error && !openPlanExists) {
    return (
      <div ref={root}>
        <FailedResult error={error} onRetry={retry} />
      </div>
    );
  }
  if (isIdle && !byItself) return <Entry onStart={start} />;

  return <Waiting isPending={isPending} />;
}
