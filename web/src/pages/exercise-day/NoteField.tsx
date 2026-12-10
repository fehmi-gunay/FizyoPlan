import { FieldError, Label, Text, TextArea, TextField as AriaTextField } from 'react-aria-components';
import { Icon } from '../../components/Icon.tsx';
import { tr } from '../../strings/tr.ts';
import styles from './NoteField.module.css';

interface NoteFieldProps {
  value: string;
  onChange: (value: string) => void;
  max: number;
  error?: string;
}

// Multi-line optional note with a counter (tasarim-dili.md § 7.8). The box stops typing at `max`; the counter is for
// the eye only, the box itself is described by the label.
export function NoteField({ value, onChange, max, error }: NoteFieldProps) {
  return (
    <AriaTextField
      value={value}
      onChange={onChange}
      maxLength={max}
      isInvalid={Boolean(error)}
      validationBehavior="aria"
      className={styles.field}
    >
      <Label className={styles.label}>
        {tr.exerciseDay.rate.note.label}
        <span className={styles.optional}> {tr.form.optional}</span>
      </Label>
      <TextArea rows={3} className={styles.input} />
      <Text slot="description" className={styles.counter} aria-hidden="true">
        {tr.exerciseDay.rate.note.counter(value.length, max)}
      </Text>
      <FieldError className={styles.error}>
        <Icon name="error" size={1.25} />
        <span>{error}</span>
      </FieldError>
    </AriaTextField>
  );
}
