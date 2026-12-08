import { bigint, datetime, int, mysqlEnum, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';
import { CONTENT_STATUSES } from './clinical-rule.js';

export const CLINICAL_LIST_KINDS = ['chronic_condition', 'red_flag'] as const;
export type ClinicalListKind = (typeof CLINICAL_LIST_KINDS)[number];

// The specialist lists of KAPSAM § 6 and § 7 (chronic conditions, red-flag symptoms). `itemKey` is the stable
// English snake_case identifier stored in surveys, exercise contraindications and red_flag rules
// (`condition.symptom`); `label` is the Turkish text shown to the user. The label is specialist content, like an
// exercise name, so it lives in the data, not in the web strings. `draft` = "uzman onayı bekliyor" (K-18).
export const clinicalListItem = mysqlTable(
  'ClinicalListItem',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    kind: mysqlEnum('kind', CLINICAL_LIST_KINDS).notNull(),
    itemKey: varchar('item_key', { length: 60 }).notNull(),
    label: varchar('label', { length: 200 }).notNull(),
    sortOrder: int('sort_order').notNull(),
    status: mysqlEnum('status', CONTENT_STATUSES).notNull().default('draft'),
    createdAt: datetime('created_at', { fsp: 3 }).notNull(),
  },
  (table) => [uniqueIndex('clinical_list_item_kind_item_uq').on(table.kind, table.itemKey)],
);
