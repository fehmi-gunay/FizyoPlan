import { commonStrings } from '../strings/common.ts';
import { Card } from './Card.tsx';
import { Icon } from './Icon.tsx';
import styles from './ChangeList.module.css';

export interface ChangeRow {
  id: string;
  // Exercise name (user side) or the name of a value ("Zorluk eşiği", panel side)
  name: string;
  // Old and new value: "3 × 12 tekrar" → "2 × 8 tekrar"
  from: string;
  // `null` = the row was removed from the plan (user side)
  to: string | null;
  // "Kalan 7 gün"; the panel side leaves it out
  remaining?: string;
}

interface ChangeListProps {
  // Card title: "Planınızdaki değişiklikler" / "Onay bekleyen değişiklik"
  title: string;
  rows: readonly ChangeRow[];
  // Shown for a removed row; the default is "Plandan çıkarıldı"
  removedText?: string;
  // Under the list, e.g. the panel's "Diğer değerler aynı."
  footnote?: string;
}

// Change list (tasarim-dili.md § 7.32): what happened to the plan, old value → new value. No strike-through.
export function ChangeList({ title, rows, removedText = commonStrings.changeList.removed, footnote }: ChangeListProps) {
  return (
    <Card>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.list}>
        {rows.map((row) => (
          <li key={row.id} className={styles.row}>
            <span className={styles.name}>
              {row.name}
              <span className="visually-hidden">: </span>
            </span>
            <span className={styles.change}>
              <span className={styles.from}>{row.from}</span>
              {row.to === null ? <span className="visually-hidden">, </span> : null}
              {row.to === null ? (
                <span className={styles.removed}>
                  <Icon name="remove" size={1.25} />
                  {removedText}
                </span>
              ) : (
                <>
                  <span aria-hidden="true" className={styles.arrow}>
                    <Icon name="arrow_forward" size={1.25} />
                  </span>
                  <span className="visually-hidden"> {commonStrings.changeList.insteadOf} </span>
                  <span className={styles.to}>{row.to}</span>
                </>
              )}
            </span>
            {row.remaining ? (
              <span className={styles.remaining}>
                <span className="visually-hidden">, </span>
                {row.remaining}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      {footnote ? <p className={styles.footnote}>{footnote}</p> : null}
    </Card>
  );
}
