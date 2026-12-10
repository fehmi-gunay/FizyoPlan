import { useId, type CSSProperties, type ReactNode } from 'react';
import { FieldError, Label, Radio, RadioGroup } from 'react-aria-components';
import { Icon } from './Icon.tsx';
import styles from './RatingScale.module.css';

type ScaleName =
  // Visible name of the scale ("Ağrı")
  | { label: string; labelledBy?: undefined }
  // Name from another element, e.g. the SUS item text
  | { label?: undefined; labelledBy: string };

type RatingScaleProps = ScaleName & {
  // First and last number: 0-10 (EX-2) or 1-5 (SU-1)
  min: number;
  max: number;
  // null = nothing chosen; no button is ever pre-selected
  value: number | null;
  onChange: (value: number) => void;
  // Meaning of the two ends under the buttons ("0 hiç yok" / "10 dayanılmaz")
  minText: string;
  maxText: string;
  // Spoken name of a button when it is more than its number ("1, Hiç katılmıyorum"); others read the number
  optionLabel?: (n: number) => string;
  // Field error under the buttons (§ 7.8)
  error?: string;
  // Under the scale, in a polite live region: the threshold warning of EX-2 (§ 7.12)
  children?: ReactNode;
};

// Number scale (tasarim-dili.md § 7.12 for 0-10, § 7.35 for 1-5): radio buttons side by side, every one at least
// 48 high. A scale of more than six buttons breaks into two rows when its own width is under 35 em.
export function RatingScale({
  label,
  labelledBy,
  min,
  max,
  value,
  onChange,
  minText,
  maxText,
  optionLabel,
  error,
  children,
}: RatingScaleProps) {
  const numbers = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const wraps = numbers.length > 6;
  const endsId = useId();
  return (
    <div className={styles.root}>
      <RadioGroup
        value={value === null ? null : String(value)}
        onChange={(v) => onChange(Number(v))}
        isInvalid={Boolean(error)}
        validationBehavior="aria"
        orientation="horizontal"
        aria-labelledby={labelledBy}
        aria-describedby={endsId}
        className={styles.group}
      >
        {label ? <Label className={styles.label}>{label}</Label> : null}
        <div
          className={`${styles.buttons} ${wraps ? styles.wraps : styles.compact}`}
          style={{ '--count': numbers.length } as CSSProperties}
        >
          {numbers.map((n) => (
            <Radio
              key={n}
              value={String(n)}
              aria-label={optionLabel ? optionLabel(n) : String(n)}
              className={styles.button}
            >
              {n}
            </Radio>
          ))}
        </div>
        <div id={endsId} className={styles.ends}>
          <span>{minText}</span>
          <span>{maxText}</span>
        </div>
        <FieldError className={styles.error}>
          <Icon name="error" size={1.25} />
          <span>{error}</span>
        </FieldError>
      </RadioGroup>
      <div aria-live="polite" className={styles.live}>
        {children}
      </div>
    </div>
  );
}
