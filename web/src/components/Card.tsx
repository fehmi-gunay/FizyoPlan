import type { ElementType, ReactNode } from 'react';
import styles from './Card.module.css';

interface CardProps {
  children: ReactNode;
  // Panel cards are denser (16 instead of 20, tasarim-dili.md § 7.4)
  dense?: boolean;
  as?: ElementType;
}

// A card has no click target of its own: the button or link inside it is the target (§ 7.4).
export function Card({ children, dense, as: Tag = 'div' }: CardProps) {
  return <Tag className={dense ? `${styles.card} ${styles.dense}` : styles.card}>{children}</Tag>;
}
