import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  datetime,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';

export const CLINICAL_RULE_TYPES = ['red_flag', 'threshold', 'intensity_limit'] as const;
// `draft` = "uzman onayı bekliyor" (K-18); draft rules are used until the specialist approves them (KAPSAM § 7).
export const CONTENT_STATUSES = ['draft', 'approved'] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

// KAPSAM § 4.1 `ClinicalRule`, K-18. The JSON shapes of `condition` and `constraint` are documented in
// `src/domain/clinical/rule-data.ts`. `ruleKey` identifies a rule across its versions (an edit inserts a row with
// version + 1, K-16); only the highest version of each rule key is in force. Seeded keys: `red_flag.<symptom>`,
// `threshold.default`. `version` >= 1.
export const clinicalRule = mysqlTable(
  'ClinicalRule',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    ruleKey: varchar('rule_key', { length: 100 }).notNull(),
    type: mysqlEnum('type', CLINICAL_RULE_TYPES).notNull(),
    description: varchar('description', { length: 500 }).notNull(),
    condition: json('condition').notNull(),
    constraint: json('constraint').notNull(),
    version: int('version').notNull().default(1),
    status: mysqlEnum('status', CONTENT_STATUSES).notNull().default('draft'),
    createdAt: datetime('created_at', { fsp: 3 }).notNull(),
  },
  (table) => [
    uniqueIndex('clinical_rule_rule_version_uq').on(table.ruleKey, table.version),
    check('clinical_rule_version_min', sql`${table.version} >= 1`),
  ],
);
