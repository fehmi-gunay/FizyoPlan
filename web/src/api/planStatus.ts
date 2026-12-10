// The six states of a plan (KAPSAM § 3), shared by every api file that carries one (today, plan, reassessment,
// panel-review, statistics, profile).
export const PLAN_STATUSES = [
  'pending_approval',
  'active',
  'suspended',
  'under_review',
  'completed',
  'terminated',
] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];
