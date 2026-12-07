import { FieldError, Input, Label, Text, TextField as AriaTextField, type TextFieldProps as AriaTextFieldProps } from 'react-aria-components';
import type { Ref } from 'react';
import { tr } from '../strings/tr.ts';
import { Icon } from './Icon.tsx';
import styles from './TextField.module.css';

interface TextFieldProps extends Omit<AriaTextFieldProps, 'className' | 'style' | 'children' | 'isInvalid'> {
  label: string;
  // Help text under the field (caption)
  description?: string;
  // The error message of this field. A field with a message is invalid; the message is shown under the field and
  // linked to it with aria-describedby (tasarim-dili.md § 7.8).
  error?: string;
  // A field that is not required says "(isteğe bağlı)" next to its label
  optional?: boolean;
  // A unit on the right of the box, e.g. "cm"
  unit?: string;
  placeholder?: string;
  inputRef?: Ref<HTMLInputElement>;
}

export function TextField({ label, description, error, optional, unit, placeholder, inputRef, ...rest }: TextFieldProps) {
  return (
    <AriaTextField {...rest} isInvalid={Boolean(error)} validationBehavior="aria" className={styles.field}>
      <Label className={styles.label}>
        {label}
        {optional ? <span className={styles.optional}> {tr.form.optional}</span> : null}
      </Label>
      <div className={styles.inputWrap}>
        <Input
          ref={inputRef}
          className={unit ? `${styles.input} ${styles.withUnit}` : styles.input}
          placeholder={placeholder}
        />
        {unit ? (
          <span className={styles.unit} aria-hidden="true">
            {unit}
          </span>
        ) : null}
      </div>
      {description ? (
        <Text slot="description" className={styles.description}>
          {description}
        </Text>
      ) : null}
      <FieldError className={styles.error}>
        <Icon name="error" size={1.25} />
        <span>{error}</span>
      </FieldError>
    </AriaTextField>
  );
}
