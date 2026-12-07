import type { ReactNode } from 'react';
import { useDelayedVisible } from '../lib/useDelayedVisible.ts';
import { tr } from '../strings/tr.ts';
import styles from './Skeleton.module.css';

const SKELETON_DELAY_MS = 1000;

interface SkeletonProps {
  width?: string;
  height?: string;
  // A card-shaped block has the card's corner radius
  card?: boolean;
}

// One block of a loading skeleton: surfaceVariant, still (nothing moves while a page loads, § 7.21)
export function Skeleton({ width = '100%', height = '1rem', card }: SkeletonProps) {
  return <div className={card ? `${styles.block} ${styles.card}` : styles.block} style={{ width, height }} />;
}

interface LoadingProps {
  children: ReactNode;
  // Tests and the loading screenshots can show the skeleton at once
  delayMs?: number;
}

// Wrapper of a skeleton: announced to screen readers at once ("Yükleniyor", aria-busy), shown after 1 s.
export function Loading({ children, delayMs = SKELETON_DELAY_MS }: LoadingProps) {
  const visible = useDelayedVisible(delayMs);
  return (
    <div className={styles.loading} aria-busy="true" role="status">
      <span className="visually-hidden">{tr.common.loading}</span>
      {visible ? <div aria-hidden="true">{children}</div> : null}
    </div>
  );
}

// General skeleton for a page that is not known yet: a title line and three cards (ekranlar.md § 12.1)
export function PageSkeleton({ delayMs }: { delayMs?: number }) {
  return (
    <Loading delayMs={delayMs}>
      <div className={styles.page}>
        <Skeleton width="45%" height="2.25rem" />
        <Skeleton height="7.5rem" card />
        <Skeleton height="7.5rem" card />
        <Skeleton height="7.5rem" card />
      </div>
    </Loading>
  );
}
