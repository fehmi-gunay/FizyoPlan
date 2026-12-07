import type { ReactNode, Ref } from 'react';
import { Icon, type IconName } from './Icon.tsx';
import styles from './Alert.module.css';

export type AlertTone = 'info' | 'warning' | 'danger' | 'success';

const defaultIcons: Record<AlertTone, IconName> = {
  info: 'info',
  warning: 'warning',
  danger: 'error',
  success: 'check_circle',
};

interface AlertProps {
  tone: AlertTone;
  title: string;
  children?: ReactNode;
  icon?: IconName;
  // One action at most: a text or outline button (tasarim-dili.md § 7.7)
  action?: ReactNode;
  // role="alert" only for an alert that appears after the page opened, never for one present on load
  announce?: boolean;
  // For moving focus to a late alert (error summary, sign-in error)
  focusRef?: Ref<HTMLDivElement>;
}

export function Alert({ tone, title, children, icon, action, announce, focusRef }: AlertProps) {
  return (
    <div
      ref={focusRef}
      className={`${styles.alert} ${styles[tone]}`}
      role={announce ? 'alert' : undefined}
      tabIndex={announce ? -1 : undefined}
    >
      <span className={styles.icon}>
        <Icon name={icon ?? defaultIcons[tone]} />
      </span>
      <div className={styles.body}>
        <p className={styles.title}>{title}</p>
        {children ? <div className={styles.text}>{children}</div> : null}
        {action ? <div className={styles.action}>{action}</div> : null}
      </div>
    </div>
  );
}
