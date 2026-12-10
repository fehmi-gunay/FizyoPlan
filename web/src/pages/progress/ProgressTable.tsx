import type { ProgressPoint } from '../../api/progress.ts';
import { tr } from '../../strings/tr.ts';
import { parseDay } from './chartLayout.ts';
import styles from './ProgressTable.module.css';

const t = tr.progress;

// PR-1b: the same data as the chart, as a table (tasarim-dili.md § 7.33 "Tablo hâli"). No thresholds here.
export function ProgressTable({ series }: { series: ProgressPoint[] }) {
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <caption className="visually-hidden">{t.tableCaption}</caption>
        <thead>
          <tr>
            <th scope="col">{t.tableDay}</th>
            <th scope="col" className={styles.number}>
              {t.tablePain}
            </th>
            <th scope="col" className={styles.number}>
              {t.tableDifficulty}
            </th>
          </tr>
        </thead>
        <tbody>
          {series.map((point) => {
            const { month, day } = parseDay(point.date);
            return (
              <tr key={point.date}>
                <th scope="row">{t.longDate(month, day)}</th>
                <td className={styles.number}>{t.number(point.pain)}</td>
                <td className={styles.number}>{t.number(point.difficulty)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
