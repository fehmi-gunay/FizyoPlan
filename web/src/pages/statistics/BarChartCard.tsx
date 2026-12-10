import { useId, useState, type CSSProperties } from 'react';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { DataTable, type DataTableColumn } from '../../components/panel/DataTable.tsx';
import { tr } from '../../strings/tr.ts';
import { formatCount } from './format.ts';
import styles from './Statistics.module.css';

export interface BarRow {
  key: string;
  name: string;
  value: number;
}

interface BarChartCardProps {
  title: string;
  description: string;
  rows: readonly BarRow[];
  // Column headers of the table form ("Puan aralığı" · "Cevap")
  nameColumn: string;
  valueColumn: string;
}

const t = tr.statistics.chart;
const BAR_HEIGHT = 20;

// One bar: plain SVG with percent coordinates. The svg is `ratio` of the track wide (CSS); the rect is 6 px wider than
// the svg and starts 6 px left of it, so its rounded left corners fall outside the clipped svg and only the right end
// is round (§ 7.40). High contrast draws the whole rounded rect with its outline (CSS). A value of 0 draws no bar.
function Bar({ ratio }: { ratio: number }) {
  return (
    <svg
      className={styles.bar}
      style={{ '--ratio': ratio } as CSSProperties}
      height={BAR_HEIGHT}
      aria-hidden="true"
      focusable="false"
    >
      <rect className={styles.barFill} x="-6" y="0" width="100%" height="100%" rx="6" ry="6" />
    </svg>
  );
}

// Bar chart card (tasarim-dili.md § 7.40): title, description, one bar per row in data order, and "Tablo olarak
// göster" for the same data as a table (§ 7.18). No axis and no floor line: the value is written. Rows are a list and
// read as "Aktif: 18"; the bars are hidden from screen readers. The bar length is relative to the largest row.
export function BarChartCard({ title, description, rows, nameColumn, valueColumn }: BarChartCardProps) {
  const titleId = useId();
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(...rows.map((row) => row.value), 0);

  const columns: DataTableColumn<BarRow>[] = [
    { id: 'name', header: nameColumn, rowHeader: true, render: (row) => row.name },
    { id: 'value', header: valueColumn, align: 'end', render: (row) => formatCount(row.value) },
  ];

  return (
    <section aria-labelledby={titleId}>
      <Card dense>
        <div className={styles.chart}>
          <div className={styles.chartHead}>
            <h3 id={titleId} className={styles.chartTitle}>
              {title}
            </h3>
            <p className={styles.chartDescription}>{description}</p>
          </div>
          {asTable ? (
            <DataTable
              caption={title}
              columns={columns}
              rows={rows}
              getRowKey={(row) => row.key}
              renderCard={(row) => (
                <div className={styles.tableCard}>
                  <span>{row.name}</span>
                  <span className={styles.value}>{formatCount(row.value)}</span>
                </div>
              )}
            />
          ) : (
            <ul className={styles.rows}>
              {rows.map((row) => (
                <li key={row.key} className={styles.row}>
                  <span className="visually-hidden">{t.rowLabel(row.name, formatCount(row.value))}</span>
                  <span className={styles.rowName} aria-hidden="true">
                    {row.name}
                  </span>
                  <span className={styles.track} aria-hidden="true">
                    {row.value > 0 && max > 0 ? <Bar ratio={row.value / max} /> : null}
                    <span className={styles.value}>{formatCount(row.value)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div>
            <Button variant="text" icon={asTable ? 'show_chart' : 'table'} onPress={() => setAsTable((on) => !on)}>
              {asTable ? t.showChart : t.showTable}
            </Button>
          </div>
        </div>
      </Card>
    </section>
  );
}
