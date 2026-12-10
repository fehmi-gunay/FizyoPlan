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
import { user } from './user.js';

export const CLINICAL_RULE_TYPES = ['red_flag', 'threshold', 'intensity_limit'] as const;
// `draft` = "uzman onayı bekliyor" (K-18); draft rules are used until the specialist approves them (KAPSAM § 7).
export const CONTENT_STATUSES = ['draft', 'approved'] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

// KAPSAM § 4.1 `ClinicalRule`, K-18. The JSON shapes of `condition` and `constraint` are documented in
// `src/domain/clinical/rule-data.ts`. `ruleKey` identifies a rule across its versions (an edit inserts a row with
// version + 1, K-16); the version in force is the newest approved one, else the newest draft (K-18, İP-16a). Seeded keys: `red_flag.<symptom>`,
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
    // `approved` = approved by an expert (K-16, K-18); only the newest approved version binds, else the newest draft.
    status: mysqlEnum('status', CONTENT_STATUSES).notNull().default('draft'),
    // RESTRICT: K-24 experts are never deleted and K-16 keeps who approved a version (İP-16a)
    approvedBy: bigint('approved_by', { mode: 'number' }).references(() => user.id, { onDelete: 'restrict' }),
    approvedAt: datetime('approved_at', { fsp: 3 }),
    // The editor who saved this version; null for seeded rows
    createdBy: bigint('created_by', { mode: 'number' }).references(() => user.id, { onDelete: 'set null' }),
    createdAt: datetime('created_at', { fsp: 3 }).notNull(),
  },
  (table) => [
    uniqueIndex('clinical_rule_rule_version_uq').on(table.ruleKey, table.version),
    check('clinical_rule_version_min', sql`${table.version} >= 1`),
  ],
);
