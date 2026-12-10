import type { ReactNode } from 'react';
import { Link } from 'react-aria-components';
import { commonStrings } from '../strings/common.ts';
import { Badge } from './Badge.tsx';
import { Card } from './Card.tsx';
import { Icon, type IconName } from './Icon.tsx';
import styles from './DayCard.module.css';

// Row status of tasarim-dili.md § 7.25: done, not done (past day), waiting (today), locked (K-17); a future
// day's row has no status (`null`).
export type DayRowStatus = 'done' | 'notDone' | 'waiting' | 'locked' | null;

export interface DayRow {
  id: string;
  name: string;
  // Body region ("Bel")
  region: string;
  status: DayRowStatus;
  // "Ağrı 2, Zorluk 3" after a done row
  detail?: string;
  // Dose: "3 × 12" or a duration; never cut
  dose: string;
  // A link row (user page, today and past days of an active plan); no href = plain row (panel, future, suspended)
  href?: string;
  // Spoken name of a link row: "Köprü kurma, 7 Nisan, bekliyor"
  linkLabel?: string;
  // User's note, shown in the panel under the name
  note?: string;
}

interface DayCardProps {
  // "Pazartesi · 22 Mart" (the page formats dates; "1. gün" in a plan not started yet)
  title: string;
  // "3 / 4 yapıldı" or "4 egzersiz"
  counter: string;
  rows: readonly DayRow[];
  // Today's card: 2 px primary edge and the "Bugün" badge
  isToday?: boolean;
  // Rest day (K-10): dashed card, "Dinlenme" badge, no rows
  isRest?: boolean;
}

const statusIcons: Record<'done' | 'notDone' | 'locked', { icon: IconName; tone: string }> = {
  done: { icon: 'check', tone: styles.success },
  notDone: { icon: 'remove', tone: styles.neutral },
  locked: { icon: 'lock', tone: styles.warning },
};

const statusWords = {
  done: commonStrings.badge.done,
  notDone: commonStrings.badge.notDone,
  waiting: commonStrings.dayCard.pending,
  locked: commonStrings.badge.locked,
};

function RowBody({ row, isLink }: { row: DayRow; isLink: boolean }): ReactNode {
  const marked = row.status === 'done' || row.status === 'notDone' || row.status === 'locked' ? statusIcons[row.status] : null;
  return (
    <>
      <span className={`${styles.statusIcon} ${marked ? marked.tone : ''}`}>
        {marked ? <Icon name={marked.icon} size={1.5} /> : null}
      </span>
      <span className={styles.name}>{row.name}</span>
      <span className={styles.dose}>{row.dose}</span>
      <span className={styles.second}>
        <span className={styles.region}>{row.region}</span>
        {row.status ? (
          <>
            {' · '}
            <span className={`${styles.word} ${marked ? marked.tone : styles.waiting}`}>{statusWords[row.status]}</span>
          </>
        ) : null}
        {row.status === 'done' && row.detail ? <span className={styles.region}>{` · ${row.detail}`}</span> : null}
      </span>
      {isLink ? (
        <span className={styles.chevron}>
          <Icon name="chevron_right" size={1.5} />
        </span>
      ) : null}
    </>
  );
}

function RowItem({ row }: { row: DayRow }) {
  return (
    <li className={styles.row}>
      {row.href ? (
        <Link href={row.href} aria-label={row.linkLabel} className={`${styles.rowGrid} ${styles.link}`}>
          <RowBody row={row} isLink />
        </Link>
      ) : (
        <div className={styles.rowGrid}>
          <RowBody row={row} isLink={false} />
        </div>
      )}
      {row.note ? (
        <p className={styles.note}>
          <span className={styles.noteLabel}>{commonStrings.dayCard.note}</span> “{row.note}”
        </p>
      ) : null}
    </li>
  );
}

// Plan day card (tasarim-dili.md § 7.25). Put the cards in <DayCardList>.
export function DayCard({ title, counter, rows, isToday, isRest }: DayCardProps) {
  return (
    <li className={styles.item} data-today={isToday ? '' : undefined} data-rest={isRest ? '' : undefined}>
      <Card dense>
        <div className={styles.head}>
          <h3 className={styles.title}>{title}</h3>
          {isToday ? <Badge variant="today" /> : null}
          {isRest ? <Badge variant="rest" /> : null}
          {isRest ? null : <span className={styles.counter}>{counter}</span>}
        </div>
        {!isRest && rows.length > 0 ? (
          <ul className={styles.rows}>
            {rows.map((row) => (
              <RowItem key={row.id} row={row} />
            ))}
          </ul>
        ) : null}
      </Card>
    </li>
  );
}

// The ordered list of day cards: columns of at least 20 rem (§ 7.25), day order left to right, top to bottom.
export function DayCardList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ol className={styles.list} aria-label={label}>
      {children}
    </ol>
  );
}
