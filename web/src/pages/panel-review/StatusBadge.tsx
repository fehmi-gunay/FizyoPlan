import type { DecisionValue, PlanStatus } from '../../api/panel-review.ts';
import { Badge, type BadgeVariant } from '../../components/Badge.tsx';

const statusVariants: Record<PlanStatus, BadgeVariant> = {
  pending_approval: 'pendingApproval',
  active: 'active',
  suspended: 'suspended',
  under_review: 'underReview',
  completed: 'completed',
  terminated: 'terminated',
};

// Plan status badge (tasarim-dili.md § 2.3)
export function PlanStatusBadge({ status }: { status: PlanStatus }) {
  return <Badge variant={statusVariants[status]} />;
}

// An expert's decision badge: "Uygun" with `thumb_up`, "Uygun değil" with `thumb_down` (§ 2.3)
export function DecisionBadge({ decision }: { decision: DecisionValue }) {
  return <Badge variant={decision === 'suitable' ? 'suitable' : 'unsuitable'} />;
}
