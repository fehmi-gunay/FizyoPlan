import { CheckboxGroup, FieldError, Text } from 'react-aria-components';
import type { Ref } from 'react';
import { Checkbox } from './Checkbox.tsx';
import { Icon } from './Icon.tsx';
import { useGroupFocus, type GroupHandle } from './useGroupFocus.ts';
import styles from './CheckboxList.module.css';

export interface CheckboxListOption {
  key: string;
  label: string;
}

// The answer: the ticked items, or "Hiçbiri". `none` and a ticked item never go together.
export interface CheckboxListValue {
  items: string[];
  none: boolean;
}

interface CheckboxListProps {
  // Accessible name of the group (the question itself is the step heading)
  label: string;
  description?: string;
  options: readonly CheckboxListOption[];
  noneLabel: string;
  value: CheckboxListValue;
  onChange: (value: CheckboxListValue) => void;
  error?: string;
  ref?: Ref<GroupHandle>;
}

// Only inside the UI: the "Hiçbiri" box is one more value of the group, never sent to the server
const NONE = '__none__';

// A list of check boxes with an exclusive "Hiçbiri" at the end: ticking it clears the others, ticking another
// clears it (ekranlar.md § 5.1).
export function CheckboxList({ label, description, options, noneLabel, value, onChange, error, ref }: CheckboxListProps) {
  const root = useGroupFocus(ref);
  const selected = value.none ? [NONE] : value.items;

  function handleChange(next: string[]) {
    if (next.includes(NONE) && !value.none) {
      onChange({ items: [], none: true });
    } else {
      onChange({ items: next.filter((item) => item !== NONE), none: false });
    }
  }

  return (
    <div ref={root}>
      <CheckboxGroup
        aria-label={label}
        value={selected}
        onChange={handleChange}
        isInvalid={Boolean(error)}
        validationBehavior="aria"
        className={styles.group}
      >
        {description ? (
          <Text slot="description" className={styles.description}>
            {description}
          </Text>
        ) : null}
        <div className={styles.list}>
          {options.map((option) => (
            <Checkbox key={option.key} value={option.key}>
              {option.label}
            </Checkbox>
          ))}
          <div className={styles.divider} aria-hidden="true" />
          <Checkbox value={NONE}>{noneLabel}</Checkbox>
        </div>
        <FieldError className={styles.error}>
          <Icon name="error" size={1.25} />
          <span>{error}</span>
        </FieldError>
      </CheckboxGroup>
    </div>
  );
}
