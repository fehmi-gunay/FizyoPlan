import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon.tsx';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  icon: IconName;
  title: string;
  text: string;
  // The next step: one button or link (tasarim-dili.md § 7.21)
  action?: ReactNode;
  // A page-level block (404) uses h1; a block inside a page uses h2
  headingLevel?: 1 | 2;
}

// Empty block: 48 px icon, title, one sentence, one action. Also the body of the GE-2 pages.
export function EmptyState({ icon, title, text, action, headingLevel = 2 }: EmptyStateProps) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <div className={styles.empty}>
      <span className={styles.icon}>
        <Icon name={icon} size={3} />
      </span>
      <Heading className={styles.title}>{title}</Heading>
      <p className={styles.text}>{text}</p>
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
