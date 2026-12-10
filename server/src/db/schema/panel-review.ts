import { bigint, datetime, index, mysqlEnum, mysqlTable, uniqueIndex, varchar } from 'drizzle-orm/mysql-core';
import { exercisePlan } from './plan.js';
import { user } from './user.js';

export const REVIEW_DECISION_VALUES = ['suitable', 'not_suitable'] as const;
export type ReviewDecisionValue = (typeof REVIEW_DECISION_VALUES)[number];

// KAPSAM § 4.6 K-19 `PlanReview`: one decision per expert per plan (unique pair), changed in place. The decision never
// touches the plan row and the user never sees it. `note` holds at most 500 characters (KAPSAM § 6; varchar counts
// characters). `createdAt` is the first save, `updatedAt` the last save = the time shown as the decision time. Times are UTC.
export const planReview = mysqlTable(
  'PlanReview',
  {
    id: bigint('id', { mode: 'number' }).autoincrement().primaryKey(),
    planId: bigint('plan_id', { mode: 'number' })
      .notNull()
      .references(() => exercisePlan.id, { onDelete: 'cascade' }),
    expertId: bigint('expert_id', { mode: 'number' })
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    decision: mysqlEnum('decision', REVIEW_DECISION_VALUES).notNull(),
    note: varchar('note', { length: 500 }),
    createdAt: datetime('created_at', { fsp: 3 }).notNull(),
    updatedAt: datetime('updated_at', { fsp: 3 }).notNull(),
  },
  (table) => [
    uniqueIndex('plan_review_plan_expert_uq').on(table.planId, table.expertId),
    index('plan_review_plan_updated_idx').on(table.planId, table.updatedAt, table.id),
  ],
);
