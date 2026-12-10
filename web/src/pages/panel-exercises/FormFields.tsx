import { useId } from 'react';
import { FieldError, Input, Label, Text, TextArea, TextField as AriaTextField } from 'react-aria-components';
import { Icon } from '../../components/Icon.tsx';
import { tr } from '../../strings/tr.ts';
import styles from './FormFields.module.css';

interface TextAreaFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  description?: string;
  error?: string;
  // Shows the "0 / 2000" counter (tasarim-dili.md § 7.8)
  countMax?: number;
  // Height in lines (§ 7.28: "Adımlar" at least 6)
  rows?: number;
}

// Multi-line text box with an optional counter (tasarim-dili.md § 7.8 "Çok satırlı metin")
export function TextAreaField({ label, value, onChange, description, error, countMax, rows = 4 }: TextAreaFieldProps) {
  return (
    <AriaTextField
      value={value}
      onChange={onChange}
      isInvalid={Boolean(error)}
      validationBehavior="aria"
      className={styles.field}
    >
      <Label className={styles.label}>{label}</Label>
      <TextArea className={styles.textarea} rows={rows} />
      <div className={styles.under}>
        {description ? (
          <Text slot="description" className={styles.help}>
            {description}
          </Text>
        ) : (
          <span />
        )}
        {countMax !== undefined ? (
          <span className={styles.counter} aria-hidden="true">
            {tr.panelExercises.form.fields.counter(value.length, countMax)}
          </span>
        ) : null}
      </div>
      <FieldError className={styles.error}>
        <Icon name="error" size={1.25} />
        <span>{error}</span>
      </FieldError>
    </AriaTextField>
  );
}

interface RangeFieldProps {
  // "Set sayısı": the fieldset's legend
  legend: string;
  minValue: string;
  maxValue: string;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
  // One message for the whole field; the boxes that are wrong get the red border
  error?: string;
  minInvalid?: boolean;
  maxInvalid?: boolean;
  // "sn" inside the boxes
  unit?: string;
}

// Number range (tasarim-dili.md § 7.8 "Sayı aralığı"): two boxes "En az" / "En çok" with "–" between them
export function RangeField({
  legend,
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
  error,
  minInvalid,
  maxInvalid,
  unit,
}: RangeFieldProps) {
  const errorId = useId();
  const f = tr.panelExercises.form.fields;
  const box = (label: string, value: string, onChange: (value: string) => void, invalid: boolean) => (
    <AriaTextField
      value={value}
      onChange={onChange}
      isInvalid={invalid}
      validationBehavior="aria"
      inputMode="numeric"
      className={styles.rangeBox}
      aria-describedby={error ? errorId : undefined}
    >
      <Label className={styles.rangeLabel}>{label}</Label>
      <div className={styles.inputWrap}>
        <Input className={unit ? `${styles.input} ${styles.withUnit}` : styles.input} />
        {unit ? (
          <span className={styles.unit} aria-hidden="true">
            {unit}
          </span>
        ) : null}
      </div>
    </AriaTextField>
  );
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.label}>{legend}</legend>
      <div className={styles.range}>
        {box(f.min, minValue, onMinChange, Boolean(minInvalid))}
        <span className={styles.dash} aria-hidden="true">
          –
        </span>
        {box(f.max, maxValue, onMaxChange, Boolean(maxInvalid))}
      </div>
      {error ? (
        <p id={errorId} className={styles.error}>
          <Icon name="error" size={1.25} />
          <span>{error}</span>
        </p>
      ) : null}
    </fieldset>
  );
}
