import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { isApiError } from '../../api/client.ts';
import { useRequestPlan } from '../../api/plan.ts';
import { useDelayedVisible } from '../../lib/useDelayedVisible.ts';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import styles from './Plan.module.css';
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

// PL-1 "Plan hazırlanıyor" and, in place, its results PL-2 (risk) and PL-3 (could not be made).
// Opening the page IS the plan request (K-5, it may take 30 s); there is no cancel button, the server work is not cut.
// A created plan goes on to PL-4. The result states live on this address on purpose: a reload asks again, which is safe
// (a risky or failed answer repeats; a plan that was saved answers ERR_INVALID_STATE and goes to PL-4).
export function PlanCreatePage() {
  const request = useRequestPlan();
  const navigate = useNavigate();
  const started = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const { mutate, reset, data, error, isPending } = request;

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    mutate();
  }, [mutate]);

  const created = data?.outcome === 'created';
  // DECISION: ERR_INVALID_STATE (K-9: an open plan exists, e.g. the request was sent from another tab or the page was
  // reloaded after the plan was saved) — chose sending the user to PL-4 over an error block because PL-4 shows the
  // waiting plan, or its own "Bu plan artık onay beklemiyor." box with a way back to Today; KAPSAM silent.
  const openPlanExists = isApiError(error) && error.code === 'ERR_INVALID_STATE';
  useEffect(() => {
    if (created || openPlanExists) void navigate(paths.planPreview, { replace: true });
  }, [created, openPlanExists, navigate]);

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

  return <Waiting isPending={isPending} />;
}
