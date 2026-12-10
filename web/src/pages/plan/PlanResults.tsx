import { iconForError, messageForError } from '../../api/errorMessages.ts';
import { isApiError } from '../../api/client.ts';
import type { RiskReason } from '../../api/plan.ts';
import { Alert } from '../../components/Alert.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { riskReasonText } from './planFormat.ts';
import styles from './Plan.module.css';

const t = tr.newPlan;

// PL-2 "Risk uyarısı" (ekranlar.md § 7). K-4: no plan. The answers that led here are the user's own, in plain words.
export function RiskResult({ reasons }: { reasons: readonly RiskReason[] }) {
  return (
    <div className={styles.narrow}>
      <PageHeader title={t.risk.title} />
      <Alert tone="danger" icon="report" title={t.risk.alertTitle}>
        {t.risk.alertText}
      </Alert>
      {reasons.length > 0 ? (
        <Card>
          <CardTitle>{t.risk.reasonsTitle}</CardTitle>
          <ul className={styles.reasons}>
            {reasons.map((reason, index) => (
              <li key={reason.kind === 'red_flag' ? reason.key : `${reason.kind}-${index}`}>{riskReasonText(reason)}</li>
            ))}
          </ul>
        </Card>
      ) : null}
      <p className={styles.explanation}>{t.risk.explanation}</p>
      {/* No filled button: the real action is outside the site (see a specialist) */}
      <div className={`${styles.actions} ${styles.actionsStart}`}>
        <ButtonLink variant="outline" href={paths.survey}>
          {t.risk.updateSurvey}
        </ButtonLink>
        <ButtonLink variant="text" href={paths.today}>
          {t.risk.backToToday}
        </ButtonLink>
      </div>
    </div>
  );
}

type FailedKind = 'survey' | 'noExercise' | 'temporary' | 'rateLimited' | 'connection';

// Which PL-3 frame an error is (ekranlar.md § 8.1). A failed connection is not a plan failure: it gets the GE-1b box.
function failedKind(error: unknown): FailedKind {
  if (!isApiError(error)) return 'temporary';
  if (error.isConnectionError) return 'connection';
  switch (error.code) {
    case 'ERR_INVALID_INPUT':
      return 'survey';
    case 'ERR_PLAN_NOT_CREATED':
      return 'noExercise';
    case 'ERR_RATE_LIMITED':
      return 'rateLimited';
    default:
      // ERR_AI_*, ERR_RULE_NOT_FOUND, ERR_DB_CONNECTION and anything else the server may answer
      return 'temporary';
  }
}

// PL-3 "Plan oluşturulamadı" (ekranlar.md § 8): nothing was saved (K-5). The error code is never shown.
export function FailedResult({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const kind = failedKind(error);
  // PL-3c has one text for every AI, rule-reading and server error (ekranlar.md § 8.1)
  const message =
    kind === 'survey'
      ? t.failed.survey
      : kind === 'rateLimited'
        ? t.failed.rateLimited
        : kind === 'noExercise'
          ? tr.errors.byCode.ERR_PLAN_NOT_CREATED
          : kind === 'temporary'
            ? tr.errors.byCode.ERR_AI_TIMEOUT
            : messageForError(error);

  if (kind === 'connection') {
    return (
      <div className={styles.narrow}>
        <PageHeader title={t.failed.title} />
        <Alert
          tone="danger"
          icon={iconForError(error)}
          title={message.title}
          action={
            <Button variant="outline" icon="refresh" onPress={onRetry}>
              {t.failed.retry}
            </Button>
          }
        >
          {message.text}
        </Alert>
      </div>
    );
  }

  return (
    <div className={styles.narrow}>
      <PageHeader title={t.failed.title} />
      <Alert tone="warning" icon="info" title={message.title}>
        {message.text}
      </Alert>
      <div className={`${styles.actions} ${styles.actionsStart}`}>
        {kind === 'survey' ? (
          <ButtonLink href={paths.survey}>{t.failed.updateSurvey}</ButtonLink>
        ) : kind === 'temporary' ? (
          <>
            <Button onPress={onRetry}>{t.failed.retry}</Button>
            <ButtonLink variant="text" href={paths.today}>
              {t.failed.backToToday}
            </ButtonLink>
          </>
        ) : (
          <ButtonLink variant="outline" href={paths.today}>
            {t.failed.backToToday}
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
