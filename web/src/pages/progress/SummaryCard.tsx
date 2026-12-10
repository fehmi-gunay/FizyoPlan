import type { ProgressSummary } from '../../api/progress.ts';
import { Card } from '../../components/Card.tsx';
import { tr } from '../../strings/tr.ts';
import styles from './ProgressPage.module.css';

const t = tr.progress;

// Summary card (PL-4 summary layout, ekranlar.md § 19.1 row 3): four numbers. K-20: "bugüne kadar planlanandan" is
// D as the API gives it (done / planned up to today), not recomputed here.
export function SummaryCard({ summary }: { summary: ProgressSummary }) {
  const items = [
    { value: t.weekPercent(summary.percent), label: t.summary.percent },
    { value: t.pair(summary.doneCount, summary.totalCount), label: t.summary.done },
    { value: t.pair(summary.doneCount, summary.plannedUntilTodayCount), label: t.summary.untilToday },
    { value: String(summary.exerciseDayCount), label: t.summary.days },
  ];
  return (
    <Card as="section">
      <h2 className="visually-hidden">{t.summaryLabel}</h2>
      <dl className={styles.summary}>
        {items.map((item) => (
          <div key={item.label} className={styles.summaryItem}>
            {/* Label first in the source (a dt comes before its dd); the CSS shows the number above it */}
            <dt className={styles.summaryLabel}>{item.label}</dt>
            <dd className={styles.summaryValue}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
