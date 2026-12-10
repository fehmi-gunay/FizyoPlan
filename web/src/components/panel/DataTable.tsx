import type { ReactNode } from 'react';
import {
  Cell,
  Column,
  Link,
  Row,
  Table,
  TableBody,
  TableHeader,
  type LinkProps,
  type SortDescriptor,
} from 'react-aria-components';
import { tr } from '../../strings/tr.ts';
import { Skeleton } from '../Skeleton.tsx';
import { Icon } from '../Icon.tsx';
import styles from './DataTable.module.css';

export interface DataTableColumn<Row> {
  id: string;
  header: string;
  // Sortable column: the header is a button with `arrow_upward` / `arrow_downward` and `aria-sort` (§ 7.18)
  sortable?: boolean;
  // Numbers sit right-aligned; numbers and dates never wrap (§ 7.18)
  align?: 'end';
  // The first column is the record's name and the row header
  rowHeader?: boolean;
  render: (row: Row) => ReactNode;
}

interface DataTableProps<Row> {
  // Hidden table caption read by screen readers ("Egzersizler, ada göre sıralı")
  caption: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  getRowKey: (row: Row) => string;
  // The card of a row below 44 em (name link, "Bel · Kolay · Sürüm 3", badge underneath, § 7.18)
  renderCard: (row: Row) => ReactNode;
  sortDescriptor?: SortDescriptor;
  onSortChange?: (descriptor: SortDescriptor) => void;
  // Shows a skeleton (header row + `skeletonRows` rows; 4 cards on a phone) instead of the rows
  loading?: boolean;
  skeletonRows?: number;
}

// Panel table (tasarim-dili.md § 7.18). Controlled: the page owns sorting and rows. An empty result is the
// page's EmptyState (§ 7.21) in place of this component. Below 44 em the table becomes a card list.
export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  renderCard,
  sortDescriptor,
  onSortChange,
  loading,
  skeletonRows = 6,
}: DataTableProps<Row>) {
  if (loading) {
    return (
      <div className={styles.root} aria-busy="true" role="status">
        <span className="visually-hidden">{tr.common.loading}</span>
        <div className={styles.skeletonTable} aria-hidden="true">
          <Skeleton height="2.5rem" />
          {Array.from({ length: skeletonRows }, (_, index) => (
            <Skeleton key={index} height="3rem" />
          ))}
        </div>
        <div className={styles.skeletonCards} aria-hidden="true">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} height="5.5rem" card />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.tableWrap}>
        <Table aria-label={caption} sortDescriptor={sortDescriptor} onSortChange={onSortChange} className={styles.table}>
          <TableHeader columns={columns}>
            {(column) => (
              <Column
                id={column.id}
                isRowHeader={column.rowHeader}
                allowsSorting={column.sortable}
                className={column.align === 'end' ? `${styles.column} ${styles.end}` : styles.column}
              >
                {({ sortDirection }) => (
                  <span className={styles.headerContent}>
                    {column.header}
                    {sortDirection ? (
                      <Icon name={sortDirection === 'ascending' ? 'arrow_upward' : 'arrow_downward'} size={1} />
                    ) : null}
                  </span>
                )}
              </Column>
            )}
          </TableHeader>
          <TableBody items={rows.map((row) => ({ key: getRowKey(row), row }))}>
            {(item) => (
              <Row id={item.key} columns={columns} className={styles.row}>
                {(column) => (
                  <Cell className={column.align === 'end' ? `${styles.cell} ${styles.end} ${styles.nowrap}` : styles.cell}>
                    {column.render(item.row)}
                  </Cell>
                )}
              </Row>
            )}
          </TableBody>
        </Table>
      </div>
      <ul className={styles.cards} aria-label={caption}>
        {rows.map((row) => (
          <li key={getRowKey(row)} className={styles.card}>
            {renderCard(row)}
          </li>
        ))}
      </ul>
    </div>
  );
}

// First-column name of a record that has a detail page: `primary`, 600; the whole row is not clickable (§ 7.18)
export function TableNameLink(props: Omit<LinkProps, 'className' | 'style'>) {
  return <Link {...props} className={styles.nameLink} />;
}

// A record without a detail page: plain text, `textPrimary` 600 (§ 7.18, İP-32)
export function TableNameText({ children }: { children: ReactNode }) {
  return <span className={styles.nameText}>{children}</span>;
}

// A cell without a value says what it means, in `textSecondary` ("Başlamadı"); never "—" (§ 7.18, İP-14)
export function TableMutedText({ children }: { children: ReactNode }) {
  return <span className={styles.muted}>{children}</span>;
}

// A small line under a badge or name ("Şifre yanlış", the e-mail under a name): `caption` `textSecondary`
export function TableCaption({ children }: { children: ReactNode }) {
  return <span className={styles.caption}>{children}</span>;
}
