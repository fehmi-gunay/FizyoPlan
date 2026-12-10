import { FieldError, Label, Radio, RadioGroup } from 'react-aria-components';
import type { Ref } from 'react';
import { Icon } from './Icon.tsx';
import { useGroupFocus, type GroupHandle } from './useGroupFocus.ts';
import styles from './Segmented.module.css';

export interface SegmentOption {
  value: string;
  label: string;
}

interface SegmentedProps {
  // The question: shown above the segments
  label: string;
  options: readonly SegmentOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  // The segments take the full width of the container and share it equally (ST-2 text size)
  fullWidth?: boolean;
  // The label stays the accessible name of the group but is not drawn (the card heading above says the same)
  hideLabel?: boolean;
  ref?: Ref<GroupHandle>;
}

// Segment: 2-4 equal options side by side, e.g. "Evet / Hayır" (tasarim-dili.md § 7.9). Radio semantics: the
// chosen part is `primaryContainer` with a check; once chosen an answer cannot be un-chosen.
export function Segmented({ label, options, value, onChange, error, fullWidth, hideLabel, ref }: SegmentedProps) {
  const root = useGroupFocus(ref);
  return (
    <div ref={root}>
      <RadioGroup
        value={value === '' ? null : value}
        onChange={onChange}
        isInvalid={Boolean(error)}
        validationBehavior="aria"
        orientation="horizontal"
        className={styles.group}
      >
        <Label className={hideLabel ? `${styles.label} visually-hidden` : styles.label}>{label}</Label>
        <div className={fullWidth ? `${styles.segments} ${styles.fullWidth}` : styles.segments}>
          {options.map((option) => (
            <Radio key={option.value} value={option.value} className={styles.segment}>
              {({ isSelected }) => (
                <>
                  {isSelected ? <Icon name="check" size={1.25} /> : null}
                  {option.label}
                </>
              )}
            </Radio>
          ))}
        </div>
        <FieldError className={styles.error}>
          <Icon name="error" size={1.25} />
          <span>{error}</span>
        </FieldError>
      </RadioGroup>
    </div>
  );
}
