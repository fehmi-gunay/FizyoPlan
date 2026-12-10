import type { ReactNode } from 'react';
import { BackLink } from './BackLink.tsx';
import styles from './PageHeader.module.css';

interface PageHeaderProps {
  // The page's only h1
  title: string;
  // Usually a <Badge>; sits next to the title and drops below it when it does not fit
  badge?: ReactNode;
  // One line under the title, e.g. "3. hafta, 3. gün · 4 egzersizden 1'i yapıldı"
  description?: ReactNode;
  // The page's single main action; at the right on wide pages, under the title on a phone
  action?: ReactNode;
  // Sub page that is not in the menu: link to the page the user came from
  back?: { label: string; href: string };
}

// Page header (tasarim-dili.md § 7.3).
export function PageHeader({ title, badge, description, action, back }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      {back ? <BackLink href={back.href}>{back.label}</BackLink> : null}
      <div className={styles.row}>
        <div className={styles.text}>
          <div className={styles.titleLine}>
            <h1 className={styles.title}>{title}</h1>
            {badge}
          </div>
          {description ? <p className={styles.description}>{description}</p> : null}
        </div>
        {action ? <div className={styles.action}>{action}</div> : null}
      </div>
    </header>
  );
}
