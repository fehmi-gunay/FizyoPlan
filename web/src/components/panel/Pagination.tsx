import { Button as AriaButton } from 'react-aria-components';
import { tr } from '../../strings/tr.ts';
import { Icon } from '../Icon.tsx';
import { pageItems } from './pageItems.ts';
import styles from './Pagination.module.css';

interface PaginationProps {
  // Left text, composed by the page: "1–20 / 128 egzersiz"
  summary: string;
  // 1-based
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}

// Under a table (tasarim-dili.md § 7.20). Controlled: the page keeps the page number in the address. One page: only
// the summary text. Below 44 em: "Önceki" / "Sonraki" and "Sayfa 1 / 7" instead of the numbers.
export function Pagination({ summary, page, pageCount, onPageChange }: PaginationProps) {
  const p = tr.panelCommon.pagination;
  const current = Math.min(Math.max(page, 1), Math.max(pageCount, 1));
  const first = current <= 1;
  const last = current >= pageCount;
  return (
    <div className={styles.container}>
      <div className={styles.root}>
        <p className={styles.summary}>{summary}</p>
        {pageCount > 1 ? (
          <nav aria-label={p.navLabel} className={styles.nav}>
            <AriaButton
              className={styles.arrow}
              isDisabled={first}
              onPress={() => onPageChange(current - 1)}
              aria-label={p.previous}
            >
              <Icon name="chevron_left" />
              <span className={styles.arrowText}>{p.previous}</span>
            </AriaButton>
            <span className={styles.pageOf}>{p.pageOf(current, pageCount)}</span>
            <ul className={styles.numbers}>
              {pageItems(current, pageCount).map((item, index) => (
                <li key={`${item}-${index}`}>
                  {item === 'gap' ? (
                    <span className={styles.gap} aria-hidden="true">
                      …
                    </span>
                  ) : (
                    <AriaButton
                      className={styles.number}
                      onPress={() => onPageChange(item)}
                      aria-label={p.pageLabel(item)}
                      aria-current={item === current ? 'page' : undefined}
                      data-current={item === current ? '' : undefined}
                    >
                      {item}
                    </AriaButton>
                  )}
                </li>
              ))}
            </ul>
            <AriaButton className={styles.arrow} isDisabled={last} onPress={() => onPageChange(current + 1)} aria-label={p.next}>
              <span className={styles.arrowText}>{p.next}</span>
              <Icon name="chevron_right" />
            </AriaButton>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
