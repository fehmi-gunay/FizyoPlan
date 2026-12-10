import { Icon, type IconName } from './Icon.tsx';
import { commonStrings } from '../strings/common.ts';
import styles from './Badge.module.css';

type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

interface VariantSpec {
  tone: Tone;
  icon: IconName;
  label: string;
  dashed?: boolean;
}

const t = commonStrings.badge;

// One row per state of tasarim-dili.md § 2.3 (colour pair, icon, label)
const variants = {
  pendingApproval: { tone: 'warning', icon: 'hourglass_top', label: t.pendingApproval },
  active: { tone: 'primary', icon: 'play_circle', label: t.active },
  suspended: { tone: 'danger', icon: 'pause_circle', label: t.suspended },
  underReview: { tone: 'warning', icon: 'autorenew', label: t.underReview },
  completed: { tone: 'success', icon: 'task_alt', label: t.completed },
  terminated: { tone: 'neutral', icon: 'block', label: t.terminated },
  risk: { tone: 'danger', icon: 'report', label: t.risk },
  notCreated: { tone: 'warning', icon: 'info', label: t.notCreated },
  done: { tone: 'success', icon: 'check', label: t.done },
  notDone: { tone: 'neutral', icon: 'remove', label: t.notDone },
  locked: { tone: 'warning', icon: 'lock', label: t.locked },
  rest: { tone: 'neutral', icon: 'bedtime', label: t.rest, dashed: true },
  today: { tone: 'primary', icon: 'radio_button_checked', label: t.today },
  verified: { tone: 'success', icon: 'verified', label: t.verified },
  expertPending: { tone: 'warning', icon: 'pending', label: t.expertPending },
  suitable: { tone: 'success', icon: 'thumb_up', label: t.suitable },
  unsuitable: { tone: 'danger', icon: 'thumb_down', label: t.unsuitable },
  inactive: { tone: 'neutral', icon: 'person_off', label: t.inactive },
  firstLoginPending: { tone: 'warning', icon: 'mail', label: t.firstLoginPending },
  loginSuccess: { tone: 'success', icon: 'check_circle', label: t.loginSuccess },
  loginFailure: { tone: 'danger', icon: 'error', label: t.loginFailure },
} satisfies Record<string, VariantSpec>;

export type BadgeVariant = keyof typeof variants;

interface BadgeProps {
  variant: BadgeVariant;
  // Only when the page needs another word than the standard label of the state
  label?: string;
}

// Status badge (tasarim-dili.md § 7.6): not clickable; icon and word carry the meaning, never colour alone.
export function Badge({ variant, label }: BadgeProps) {
  const spec: VariantSpec = variants[variant];
  const className = [styles.badge, styles[spec.tone], spec.dashed ? styles.dashed : ''].filter(Boolean).join(' ');
  return (
    <span className={className}>
      <Icon name={spec.icon} size={1.25} />
      {label ?? spec.label}
    </span>
  );
}
