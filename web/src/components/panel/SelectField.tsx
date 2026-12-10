import { Button, FieldError, Label, ListBox, ListBoxItem, Popover, Select, SelectValue } from 'react-aria-components';
import { Icon } from '../Icon.tsx';
import styles from './SelectField.module.css';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  label: string;
  options: readonly SelectOption[];
  // '' means nothing chosen (shows the placeholder)
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  // "filter": compact box in a filter bar that reads "Bölge: Tümü" (label and value in the button, § 7.19).
  // "field": label above the box, for a form (§ 7.8, § 7.9). A filter has no error line: `error` is ignored there.
  variant?: 'field' | 'filter';
}

// Drop-down list (tasarim-dili.md § 7.9): text-box look with `expand_more`, list on `surface` with a check on the
// chosen row. Controlled; the page keeps the value (and, for a filter, writes it to the address).
export function SelectField({ label, options, value, onChange, placeholder, error, variant = 'field' }: SelectFieldProps) {
  const isFilter = variant === 'filter';
  return (
    <Select
      selectedKey={value === '' ? null : value}
      onSelectionChange={(key) => onChange(key === null ? '' : String(key))}
      isInvalid={!isFilter && Boolean(error)}
      validationBehavior="aria"
      placeholder={placeholder}
      aria-label={isFilter ? label : undefined}
      className={`${styles.field} ${isFilter ? styles.filter : ''}`}
    >
      {isFilter ? null : <Label className={styles.label}>{label}</Label>}
      <Button className={styles.button}>
        {isFilter ? <span className={styles.prefix}>{label}:</span> : null}
        <SelectValue className={styles.value} />
        <Icon name="expand_more" size={1.25} />
      </Button>
      <FieldError className={styles.error}>
        <Icon name="error" size={1.25} />
        <span>{error}</span>
      </FieldError>
      <Popover className={styles.popover} placement="bottom start">
        <ListBox className={styles.list}>
          {options.map((option) => (
            <ListBoxItem key={option.value} id={option.value} textValue={option.label} className={styles.item}>
              {({ isSelected }) => (
                <>
                  <span className={styles.check}>{isSelected ? <Icon name="check" size={1.25} /> : null}</span>
                  {option.label}
                </>
              )}
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </Select>
  );
}
