import { useState } from 'react';
import type { ProgressPoint, ProgressThresholds } from '../../api/progress.ts';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { tr } from '../../strings/tr.ts';
import { ProgressChart } from './ProgressChart.tsx';
import { ProgressTable } from './ProgressTable.tsx';
import styles from './ProgressPage.module.css';

const t = tr.progress;

// The spoken summary: "Ağrı 3,8'den 2,0'a, zorluk 5,0'dan 3,0'a indi; 13 egzersiz günü."
function summaryOf(series: ProgressPoint[]): string {
  const first = series[0];
  const last = series[series.length - 1];
  if (series.length === 1) return t.chartSummaryOneDay(first.pain, first.difficulty);
  return t.chartSummary(
    { first: first.pain, last: last.pain },
    { first: first.difficulty, last: last.difficulty },
    series.length,
  );
}

function Legend({ hasThreshold }: { hasThreshold: boolean }) {
  return (
    <ul className={styles.legend} aria-hidden="true">
      <li className={`${styles.legendItem} ${styles.painText}`}>
        <svg width="24" height="12" className={styles.legendSvg}>
          <line x1="0" y1="6" x2="24" y2="6" className={styles.legendPain} />
          <circle cx="12" cy="6" r="4" className={styles.legendPainFill} />
        </svg>
        {t.legend.pain}
      </li>
      <li className={`${styles.legendItem} ${styles.difficultyText}`}>
        <svg width="24" height="12" className={styles.legendSvg}>
          <line x1="0" y1="6" x2="24" y2="6" className={styles.legendDifficulty} />
          <rect x="8" y="2" width="8" height="8" className={styles.legendDifficultyFill} />
        </svg>
        {t.legend.difficulty}
      </li>
      {hasThreshold ? (
        <li className={`${styles.legendItem} ${styles.secondaryText}`}>
          <svg width="24" height="12" className={styles.legendSvg}>
            <line x1="0" y1="6" x2="24" y2="6" className={styles.legendThreshold} />
          </svg>
          {t.legend.threshold}
        </li>
      ) : null}
    </ul>
  );
}

interface ChartCardProps {
  series: ProgressPoint[];
  thresholds: ProgressThresholds | null;
}

// "Ağrı ve zorluk" card: PR-1a chart, PR-1b table (same page, the choice is not kept in the address), PR-1c empty.
export function ChartCard({ series, thresholds }: ChartCardProps) {
  const [asTable, setAsTable] = useState(false);

  if (series.length === 0) {
    return (
      <Card as="section">
        <h2 className={styles.cardTitle}>{t.chartTitle}</h2>
        <EmptyState icon="show_chart" title={t.noMarks.title} text={t.noMarks.text} />
      </Card>
    );
  }

  return (
    <Card as="section">
      <h2 className={styles.cardTitle}>{t.chartTitle}</h2>
      <p className={styles.cardText}>{t.chartText}</p>
      {asTable ? null : <Legend hasThreshold={thresholds !== null} />}
      {asTable ? (
        <ProgressTable series={series} />
      ) : (
        <ProgressChart series={series} thresholds={thresholds} summary={summaryOf(series)} />
      )}
      <div className={styles.toggle}>
        <Button variant="text" icon={asTable ? 'show_chart' : 'table'} onPress={() => setAsTable((v) => !v)}>
          {asTable ? t.showChart : t.showTable}
        </Button>
      </div>
    </Card>
  );
}
