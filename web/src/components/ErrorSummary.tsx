import { useEffect, useRef } from 'react';
import { tr } from '../strings/tr.ts';
import { Alert } from './Alert.tsx';
import styles from './ErrorSummary.module.css';

export interface ErrorSummaryItem {
  // Stable key of the field, e.g. its form name
  name: string;
  // The field label shown as the link text
  label: string;
  // Moves focus to the (first invalid) control of that field
  focus: () => void;
}

interface ErrorSummaryProps {
  items: readonly ErrorSummaryItem[];
  // Changes on every submit that failed: the summary takes focus each time (tasarim-dili.md § 7.8)
  focusKey: number;
}

// "2 alanı düzeltin:" with a link to each field, at the top of the form. role="alert", focus goes to the box.
export function ErrorSummary({ items, focusKey }: ErrorSummaryProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focusKey > 0) boxRef.current?.focus();
  }, [focusKey]);

  if (items.length === 0) return null;
  return (
    <Alert tone="danger" title={tr.form.summaryTitle(items.length)} announce focusRef={boxRef}>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.name}>
            <a
              href={`#${item.name}`}
              className={styles.link}
              onClick={(event) => {
                event.preventDefault();
                item.focus();
              }}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </Alert>
  );
}
