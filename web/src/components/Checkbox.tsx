import { useId, type ReactNode } from 'react';
import { Checkbox as AriaCheckbox, type CheckboxProps as AriaCheckboxProps } from 'react-aria-components';
import { Icon } from './Icon.tsx';
import styles from './Checkbox.module.css';

interface CheckboxProps extends Omit<AriaCheckboxProps, 'className' | 'style' | 'children' | 'isInvalid'> {
  children: ReactNode;
  // Error message of this field: the box and the text turn to the error look, the text is linked with aria-describedby
  error?: string;
}

// Check box: the whole row (box and text) is the target, 48 px high (tasarim-dili.md § 7.9).
export function Checkbox({ children, error, ...rest }: CheckboxProps) {
  const errorId = useId();
  return (
    <div className={styles.wrap}>
      <AriaCheckbox
        {...rest}
        isInvalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={styles.checkbox}
      >
        <span className={styles.box} aria-hidden="true">
          <svg viewBox="0 0 18 18" className={styles.tick} focusable="false">
            <polyline points="3.5,9.5 7.5,13.5 14.5,4.5" fill="none" strokeWidth="2.2" />
          </svg>
        </span>
        <span className={styles.text}>{children}</span>
      </AriaCheckbox>
      {error ? (
        <p id={errorId} className={styles.error}>
          <Icon name="error" size={1.25} />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
