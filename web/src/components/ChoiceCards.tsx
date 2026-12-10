import { FieldError, Radio, RadioGroup, Text } from 'react-aria-components';
import type { Ref } from 'react';
import { Icon } from './Icon.tsx';
import { useGroupFocus, type GroupHandle } from './useGroupFocus.ts';
import styles from './ChoiceCards.module.css';

export interface ChoiceCardOption {
  value: string;
  title: string;
  text: string;
}

interface ChoiceCardsProps {
  // Accessible name of the group (the question itself is the step heading)
  label: string;
  options: readonly ChoiceCardOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  // Two columns from 44 em (ST-2 theme cards); default one column
  columns?: 1 | 2;
  ref?: Ref<GroupHandle>;
}

// Choice cards: big options with a one-line explanation, one group works like radio buttons (arrow keys);
// the chosen card has a 2 px primary border and a check (tasarim-dili.md § 7.9).
export function ChoiceCards({ label, options, value, onChange, error, columns = 1, ref }: ChoiceCardsProps) {
  const root = useGroupFocus(ref);
  return (
    <div ref={root}>
      <RadioGroup
        aria-label={label}
        value={value === '' ? null : value}
        onChange={onChange}
        isInvalid={Boolean(error)}
        validationBehavior="aria"
        className={styles.group}
      >
        <div className={columns === 2 ? `${styles.cards} ${styles.twoColumns}` : styles.cards}>
          {options.map((option) => (
            <Radio key={option.value} value={option.value} className={styles.card}>
              <span className={styles.title}>{option.title}</span>
              <Text slot="description" className={styles.text}>
                {option.text}
              </Text>
              <span className={styles.check} aria-hidden="true">
                <Icon name="check_circle" />
              </span>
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

