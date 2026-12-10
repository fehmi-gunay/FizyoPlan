import { useId, type ReactNode } from 'react';
import styles from './StatTile.module.css';

interface StatTileProps {
  // Name of the number, `h2` or `h3` depending on the page
  title: string;
  headingLevel?: 2 | 3;
  // The number as written ("1.204", "%90,3"); with no value the page passes `emptyText` and no value
  value?: string;
  // "Henüz yok": in place of the value when there is none (0 is a value and is written, § 7.38)
  emptyText?: string;
  // One line: context or how it is calculated
  description: string;
  // Optional link at the bottom ("Planları gör"): a TextLink the page builds
  link?: ReactNode;
}

// Number box (tasarim-dili.md § 7.38): ad, `number` value, one line of text, optional link at the bottom. No colour
// meaning, no arrows. Put tiles in `StatTileGrid`.
export function StatTile({ title, headingLevel = 2, value, emptyText, description, link }: StatTileProps) {
  const id = useId();
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section aria-labelledby={id} className={styles.tile}>
      <Heading id={id} className={styles.title}>
        {title}
      </Heading>
      {value !== undefined ? <p className={styles.value}>{value}</p> : <p className={styles.empty}>{emptyText}</p>}
      <p className={styles.description}>{description}</p>
      {link ? <div className={styles.link}>{link}</div> : null}
    </section>
  );
}

// Grid of tiles: `repeat(auto-fit, minmax(min(100%, 15rem), 1fr))`, gap 12, same height per row
export function StatTileGrid({ children }: { children: ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}
