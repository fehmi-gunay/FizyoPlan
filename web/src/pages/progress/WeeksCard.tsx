import type { ProgressWeek } from '../../api/progress.ts';
import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { ProgressBar } from '../../components/ProgressBar.tsx';
import { tr } from '../../strings/tr.ts';
import { parseDay } from './chartLayout.ts';
import styles from './ProgressPage.module.css';

const t = tr.progress;

function WeekRow({ week }: { week: ProgressWeek }) {
  const start = parseDay(week.startDate);
  const end = parseDay(week.endDate);
  const range = t.weekRange(start.month, start.day, end.month, end.day);
  const upcoming = week.state === 'upcoming';
  return (
    <li className={styles.week}>
      <p className={styles.weekName}>{t.week(week.week)}</p>
      <p className={styles.weekRange}>
        {range}
        {week.state === 'current' ? t.thisWeek : ''}
      </p>
      {upcoming ? (
        <p className={styles.weekValue}>{t.notStarted}</p>
      ) : (
        <>
          <ProgressBar
            value={week.doneCount}
            max={week.totalCount}
            label={t.week(week.week)}
            valueText={t.weekSpoken(week.doneCount, week.totalCount)}
            hideText
          />
          <p className={styles.weekValue} aria-hidden="true">
            {t.weekValue(week.doneCount, week.totalCount, week.percent)}
          </p>
        </>
      )}
    </li>
  );
}

// "Haftalar" card: one row per week, always four (docs/api/progress.md). An upcoming week has no bar.
export function WeeksCard({ weeks }: { weeks: ProgressWeek[] }) {
  return (
    <Card as="section">
      <CardTitle>{t.weeksTitle}</CardTitle>
      <ul className={styles.weeks}>
        {weeks.map((week) => (
          <WeekRow key={week.week} week={week} />
        ))}
      </ul>
    </Card>
  );
}
