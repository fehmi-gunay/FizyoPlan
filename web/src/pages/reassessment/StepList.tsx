import type { ReactNode } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { tr } from '../../strings/tr.ts';
import styles from './StepList.module.css';

const t = tr.reassessment.suspended;

export type StepState = 'current' | 'done' | 'locked';

export interface Step {
  id: string;
  state: StepState;
  title: string;
  text: string;
  // The action (current step), the "done" line (finished step) or the "not open yet" sentence (locked step)
  content: ReactNode;
}

interface StepListProps {
  steps: readonly Step[];
  label: string;
}

const stateWords: Record<StepState, string> = {
  current: t.stepStateCurrent,
  done: t.stepStateDone,
  locked: t.stepStateLocked,
};

// Step list (tasarim-dili.md § 7.31): numbered circles joined by a line; the current step has the action.
export function StepList({ steps, label }: StepListProps) {
  return (
    <ol className={styles.list} aria-label={label}>
      {steps.map((step, index) => (
        <li key={step.id} className={styles.step} data-state={step.state} aria-current={step.state === 'current' ? 'step' : undefined}>
          <span className={styles.circle} aria-hidden="true">
            {step.state === 'done' ? <Icon name="check" size={1.25} /> : index + 1}
          </span>
          <div className={styles.body}>
            <h3 className={styles.title}>
              {step.title}
              <span className="visually-hidden">{`, ${stateWords[step.state]}`}</span>
            </h3>
            <p className={styles.text}>{step.text}</p>
            <div className={styles.content}>{step.content}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}
