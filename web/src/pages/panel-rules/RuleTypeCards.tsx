import { useId, type Ref } from 'react';
import { FieldError, Radio, RadioGroup, Text } from 'react-aria-components';
import { Icon } from '../../components/Icon.tsx';
import { useGroupFocus, type GroupHandle } from '../../components/useGroupFocus.ts';
import styles from './RuleTypeCards.module.css';

export interface RuleTypeOption {
  value: string;
  title: string;
  text: string;
  // A card that cannot be chosen stays visible with its reason (tasarim-dili.md § 7.9 "Pasif seçim kartı")
  disabledReason?: string;
}

interface RuleTypeCardsProps {
  label: string;
  options: readonly RuleTypeOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  ref?: Ref<GroupHandle>;
}

// Choice cards with disabled cards that say why (XP-6). Like ChoiceCards, but a card may be passive; the arrow keys
// skip it and its reason is read with it.
export function RuleTypeCards({ label, options, value, onChange, error, ref }: RuleTypeCardsProps) {
  const root = useGroupFocus(ref);
  const idBase = useId();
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
        <div className={styles.cards}>
          {options.map((option) => {
            const reasonId = `${idBase}-${option.value}`;
            return (
              <Radio
                key={option.value}
                value={option.value}
                isDisabled={Boolean(option.disabledReason)}
                aria-describedby={option.disabledReason ? reasonId : undefined}
                className={styles.card}
              >
                <span className={styles.title}>{option.title}</span>
                <Text slot="description" className={styles.text}>
                  {option.text}
                </Text>
                {option.disabledReason ? (
                  <span id={reasonId} className={styles.reason}>
                    <Icon name="info" size={1.25} />
                    <span>{option.disabledReason}</span>
                  </span>
                ) : null}
                <span className={styles.check} aria-hidden="true">
                  <Icon name="check_circle" />
                </span>
              </Radio>
            );
          })}
        </div>
        <FieldError className={styles.error}>
          <Icon name="error" size={1.25} />
          <span>{error}</span>
        </FieldError>
      </RadioGroup>
    </div>
  );
}
