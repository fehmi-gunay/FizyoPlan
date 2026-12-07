import { useId, useImperativeHandle, useRef, type Ref } from 'react';
import { tr } from '../strings/tr.ts';
import { Icon } from './Icon.tsx';
import styles from './DateField.module.css';

// The three parts as the user picks them; "" = not chosen yet ("Seçin")
export interface DateParts {
  day: string;
  month: string;
  year: string;
}

export interface DateFieldHandle {
  // Focus the first list that is marked invalid, else the first list (the error summary link uses it)
  focus: () => void;
}

interface DateFieldProps {
  legend: string;
  value: DateParts;
  onChange: (value: DateParts) => void;
  onBlur?: () => void;
  // Years in the year list, newest first
  years: readonly number[];
  // One message for the whole field (tasarim-dili.md § 7.8)
  error?: string;
  // Which lists get the red border; with an error and no flags every list does
  invalidParts?: Partial<Record<keyof DateParts, boolean>>;
  ref?: Ref<DateFieldHandle>;
}

const PARTS = ['day', 'month', 'year'] as const;
const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

// Date field with three native lists: Gün, Ay, Yıl (tasarim-dili.md § 7.8). The browser's own list opens, so
// a phone shows its wheel and a keyboard user can type "1974" or "May".
export function DateField({ legend, value, onChange, onBlur, years, error, invalidParts, ref }: DateFieldProps) {
  const errorId = useId();
  const baseId = useId();
  const selects = useRef<Partial<Record<keyof DateParts, HTMLSelectElement | null>>>({});

  const isInvalid = (part: keyof DateParts): boolean => {
    if (!error) return false;
    return invalidParts ? Boolean(invalidParts[part]) : true;
  };

  useImperativeHandle(ref, () => ({
    focus: () => {
      const target = PARTS.find((part) => isInvalid(part)) ?? 'day';
      selects.current[target]?.focus();
    },
  }));

  const options: Record<keyof DateParts, { label: string; items: { value: string; text: string }[] }> = {
    day: { label: tr.form.day, items: DAYS.map((day) => ({ value: String(day), text: String(day) })) },
    month: {
      label: tr.form.month,
      items: tr.form.months.map((name, index) => ({ value: String(index + 1), text: name })),
    },
    year: { label: tr.form.year, items: years.map((year) => ({ value: String(year), text: String(year) })) },
  };

  return (
    <fieldset className={styles.field}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.parts}>
        {PARTS.map((part) => (
          <div key={part} className={`${styles.part} ${styles[part]}`}>
            <label htmlFor={`${baseId}-${part}`} className={styles.label}>
              {options[part].label}
            </label>
            <div className={styles.selectWrap}>
              <select
                id={`${baseId}-${part}`}
                ref={(element) => {
                  selects.current[part] = element;
                }}
                className={styles.select}
                value={value[part]}
                onChange={(event) => onChange({ ...value, [part]: event.target.value })}
                onBlur={onBlur}
                aria-invalid={isInvalid(part) ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                data-invalid={isInvalid(part) ? '' : undefined}
              >
                <option value="">{tr.form.choose}</option>
                {options[part].items.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.text}
                  </option>
                ))}
              </select>
              <span className={styles.chevron} aria-hidden="true">
                <Icon name="expand_more" size={1.25} />
              </span>
            </div>
          </div>
        ))}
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
