import { Button as AriaButton, Link as AriaLink, type ButtonProps as AriaButtonProps, type LinkProps } from 'react-aria-components';
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon.tsx';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'outline' | 'text' | 'danger';
export type ButtonSize = 'md' | 'sm';

interface LookProps {
  variant?: ButtonVariant;
  // "sm" (40 px) only in a panel table (tasarim-dili.md § 7.5)
  size?: ButtonSize;
  fullWidth?: boolean;
  icon?: IconName;
}

function classes({ variant = 'primary', size = 'md', fullWidth }: LookProps): string {
  return [styles.button, styles[variant], size === 'sm' ? styles.small : '', fullWidth ? styles.fullWidth : '']
    .filter(Boolean)
    .join(' ');
}

interface ButtonProps extends Omit<AriaButtonProps, 'className' | 'style' | 'children'>, LookProps {
  children: ReactNode;
  // While pending the text is replaced by a spinner and this text, a second press is blocked (§ 7.0)
  pendingText?: string;
}

// Button that does something on this page (tasarim-dili.md § 7.5). A button that goes to another page is ButtonLink.
export function Button({ variant, size, fullWidth, icon, children, pendingText, isPending, ...rest }: ButtonProps) {
  return (
    <AriaButton {...rest} isPending={isPending} className={classes({ variant, size, fullWidth })}>
      {isPending ? (
        <>
          <span className={styles.spinner} aria-hidden="true" />
          {pendingText ?? children}
        </>
      ) : (
        <>
          {icon ? <Icon name={icon} size={1.25} /> : null}
          {children}
        </>
      )}
    </AriaButton>
  );
}

interface ButtonLinkProps extends Omit<LinkProps, 'className' | 'style' | 'children'>, LookProps {
  children: ReactNode;
}

// A link that looks like a button: only for the main action that changes the page (tasarim-dili.md § 7.5).
export function ButtonLink({ variant, size, fullWidth, icon, children, ...rest }: ButtonLinkProps) {
  return (
    <AriaLink {...rest} className={classes({ variant, size, fullWidth })}>
      {icon ? <Icon name={icon} size={1.25} /> : null}
      {children}
    </AriaLink>
  );
}
