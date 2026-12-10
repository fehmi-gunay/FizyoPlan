import type { ReactNode } from 'react';
import styles from './InfoList.module.css';

export interface InfoRow {
  id: string;
  label: string;
  value: ReactNode;
  // A button at the right of the row (e.g. "Düzenle")
  action?: ReactNode;
}

// Read-only summary list (tasarim-dili.md § 7.26): label above (phone) or beside (wide) its value.
export function InfoList({ rows }: { rows: readonly InfoRow[] }) {
  return (
    <dl className={styles.list}>
      {rows.map((row) => (
        <div key={row.id} className={styles.row}>
          <dt className={styles.label}>{row.label}</dt>
          <dd className={styles.value}>{row.value}</dd>
          {row.action ? <div className={styles.action}>{row.action}</div> : null}
        </div>
      ))}
    </dl>
  );
}
