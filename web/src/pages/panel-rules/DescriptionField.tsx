import { FieldError, Label, Text, TextArea, TextField as AriaTextField } from 'react-aria-components';
import type { Ref } from 'react';
import { Icon } from '../../components/Icon.tsx';
import styles from './DescriptionField.module.css';

interface DescriptionFieldProps {
  label: string;
  help: string;
  // "35 / 500": the page composes it
  counter: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  inputRef?: Ref<HTMLTextAreaElement>;
}

// Multi-line text box with a character counter (tasarim-dili.md § 7.8, XP-6 "Açıklama"). No shared text area exists.
export function DescriptionField({ label, help, counter, value, onChange, onBlur, error, inputRef }: DescriptionFieldProps) {
  return (
    <AriaTextField
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      isInvalid={Boolean(error)}
      validationBehavior="aria"
      className={styles.field}
    >
      <Label className={styles.label}>{label}</Label>
      <TextArea ref={inputRef} rows={3} className={styles.input} />
      <div className={styles.meta}>
        <Text slot="description" className={styles.help}>
          {help}
        </Text>
        <span className={styles.counter} aria-hidden="true">
          {counter}
        </span>
      </div>
      <FieldError className={styles.error}>
        <Icon name="error" size={1.25} />
        <span>{error}</span>
      </FieldError>
    </AriaTextField>
  );
}
