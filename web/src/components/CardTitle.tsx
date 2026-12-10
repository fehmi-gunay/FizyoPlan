import type { ReactNode } from 'react';
import styles from './CardTitle.module.css';

interface CardTitleProps {
  children: ReactNode;
  // Heading level inside the page: h2 for a card that is a page section, h3 under an h2 (default h2)
  as?: 'h2' | 'h3';
  id?: string;
}

// Card title: `titleMedium` (tasarim-dili.md § 7.4).
export function CardTitle({ children, as: Tag = 'h2', id }: CardTitleProps) {
  return (
    <Tag id={id} className={styles.title}>
      {children}
    </Tag>
  );
}
