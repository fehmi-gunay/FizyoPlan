import type { ReactNode } from 'react';
import styles from './DetailLayout.module.css';

interface DetailLayoutProps {
  // Left column: the record's main content (video, steps, plan)
  main: ReactNode;
  // Right column: info cards (InfoCard). Below 56 em they follow the main content.
  aside: ReactNode;
}

// Body of a panel detail page (tasarim-dili.md § 7.27): two columns `1fr` + 20 rem from 56 em, one column below.
// The page puts BackLink, the detail header (İP-45 PageHeader) and the status box above this.
export function DetailLayout({ main, aside }: DetailLayoutProps) {
  return (
    <div className={styles.shell}>
      <div className={styles.body}>
        <div className={styles.main}>{main}</div>
        <div className={styles.aside}>{aside}</div>
      </div>
    </div>
  );
}

export interface InfoItem {
  label: string;
  // The value; when there is none the page passes the words ("Yok"), never "—" (§ 7.26)
  value: ReactNode;
}

interface InfoCardProps {
  // Card heading, `h2` ("Bilgiler", "Onay ve sürüm")
  title: string;
  items: readonly InfoItem[];
}

// Read-only list card (§ 7.26 "salt okunur hâli"): title and a `<dl>`, each row a label and a value.
export function InfoCard({ title, items }: InfoCardProps) {
  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>{title}</h2>
      <dl className={styles.list}>
        {items.map((item) => (
          <div key={item.label} className={styles.row}>
            <dt className={styles.term}>{item.label}</dt>
            <dd className={styles.value}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
