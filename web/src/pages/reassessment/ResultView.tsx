import {
  type DoseValues,
  type PlanChange,
  type ReassessmentResult,
  type RiskReason,
} from '../../api/reassessment.ts';
import { Alert } from '../../components/Alert.tsx';
import { Badge } from '../../components/Badge.tsx';
import { ButtonLink } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { ChangeList, type ChangeRow } from '../../components/ChangeList.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import { formatDayAt, formatRange, istanbulDate } from './format.ts';
import pageStyles from './Pages.module.css';

const t = tr.reassessment.result;

function doseText(dose: DoseValues, mode: 'reps' | 'timed'): string {
  return mode === 'timed' ? t.dose.timed(dose.sets, dose.durationSeconds ?? 0) : t.dose.reps(dose.sets, dose.reps ?? 0);
}

function changeRows(changes: readonly PlanChange[]): ChangeRow[] {
  return changes.map((change) => {
    return {
      id: String(change.planExerciseId),
      name: change.exerciseName,
      from: doseText(change.before, change.mode),
      to: change.after ? doseText(change.after, change.mode) : null,
      remaining: t.remainingDays(change.remainingDays),
    };
  });
}

function reasonText(reason: RiskReason): string {
  if (reason.kind === 'red_flag') return reason.label;
  if (reason.kind === 'recent_surgery') return t.terminated.referral.recentSurgery;
  return t.terminated.referral.traumaHistory;
}

interface ResultViewProps {
  result: ReassessmentResult;
}

// PL-6d / PL-6e and the other results of "Yeniden değerlendir" (ekranlar.md § 18.2, K-14).
export function ResultView({ result }: ResultViewProps) {
  const { plan } = result;
  const range = plan.startDate && plan.endDate ? formatRange(plan.startDate, plan.endDate) : null;

  if (result.outcome === 'resumed') {
    const completed = plan.status === 'completed';
    const r = t.resumed;
    const rows = changeRows(result.changes);
    const anyRemoved = result.changes.some((change) => change.action === 'removed');
    const text =
      rows.length === 0
        ? r.alertTextNone
        : anyRemoved
          ? r.alertTextLightened
          : rows.length === 1
            ? r.alertTextOne
            : r.alertTextMany;
    return (
      <div className={`${pageStyles.page} ${pageStyles.narrow}`}>
        <PageHeader
          title={completed ? r.completedTitle : r.title}
          badge={<Badge variant={completed ? 'completed' : 'active'} />}
          description={range && plan.endDate && !completed ? r.description(range, formatDayAt(plan.endDate)) : undefined}
        />
        <Alert tone="success" title={completed ? r.completedAlertTitle : r.alertTitle}>
          {completed ? r.completedAlertText : text}
        </Alert>
        {rows.length > 0 ? <ChangeList title={t.changesTitle} rows={rows} /> : null}
        <div className={pageStyles.actions}>
          <ButtonLink href={paths.today}>{r.backToday}</ButtonLink>
          <ButtonLink href={paths.plan} variant="outline">
            {r.seePlan}
          </ButtonLink>
        </div>
      </div>
    );
  }

  const terminated = t.terminated;
  // The page's own clock: the answer has no end time and the plan ended a moment ago
  const endedAt = formatDayAt(istanbulDate(new Date()));
  const header = (
    <PageHeader
      title={terminated.title}
      badge={<Badge variant="terminated" />}
      description={range ? terminated.description(range, endedAt) : undefined}
    />
  );

  if (result.outcome === 'terminated_no_exercises') {
    const e = terminated.noExercises;
    return (
      <div className={`${pageStyles.page} ${pageStyles.narrow}`}>
        {header}
        <Alert tone="warning" icon="info" title={e.alertTitle}>
          {e.alertText}
        </Alert>
        {result.changes.length > 0 ? <ChangeList title={t.changesTitle} rows={changeRows(result.changes)} /> : null}
        <div className={pageStyles.actions}>
          <ButtonLink href={paths.planCreate}>{e.newPlan}</ButtonLink>
          <ButtonLink href={paths.today} variant="text">
            {terminated.backToday}
          </ButtonLink>
        </div>
      </div>
    );
  }

  // terminated_risky and terminated_unassessable: the referral warning (K-4)
  const e = terminated.referral;
  const risky = result.outcome === 'terminated_risky';
  return (
    <div className={`${pageStyles.page} ${pageStyles.narrow}`}>
      {header}
      <Alert tone="danger" icon="report" title={e.alertTitle}>
        {e.alertText}
      </Alert>
      {risky && result.reasons.length > 0 ? (
        <Card>
          <CardTitle>{e.reasonsTitle}</CardTitle>
          <ul className={pageStyles.reasons}>
            {result.reasons.map((reason, index) => (
              <li key={`${reason.kind}-${index}`}>{reasonText(reason)}</li>
            ))}
          </ul>
        </Card>
      ) : null}
      <p className={pageStyles.explanation}>
        {risky ? e.explanation : `${terminated.unassessable.sentence} ${terminated.unassessable.records}`}
      </p>
      <div className={pageStyles.actions}>
        <ButtonLink href={paths.survey} variant="outline">
          {e.updateSurvey}
        </ButtonLink>
        <ButtonLink href={paths.today} variant="text">
          {terminated.backToday}
        </ButtonLink>
      </div>
    </div>
  );
}
