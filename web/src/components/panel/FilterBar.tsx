import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Input, Label, SearchField, ToggleButton } from 'react-aria-components';
import { tr } from '../../strings/tr.ts';
import { Button } from '../Button.tsx';
import { Icon } from '../Icon.tsx';
import styles from './FilterBar.module.css';

interface FilterBarProps {
  // Search box (FilterSearch), drop-downs (SelectField variant="filter") and FilterChips, in this order
  children: ReactNode;
  // True while any filter is set: only then "Filtreleri temizle" shows (§ 7.19)
  hasActiveFilters: boolean;
  onClear: () => void;
  // Count text read when the table changes ("3 egzersiz", aria-live polite). The page composes it.
  resultAnnouncement?: string;
}

// Row above a table (tasarim-dili.md § 7.19). Holds no filter state: the page keeps it in the address (query).
export function FilterBar({ children, hasActiveFilters, onClear, resultAnnouncement }: FilterBarProps) {
  return (
    <div className={styles.bar} role="search">
      {children}
      {hasActiveFilters ? (
        <Button variant="text" onPress={onClear}>
          {tr.panelCommon.filters.clear}
        </Button>
      ) : null}
      <p className="visually-hidden" aria-live="polite">
        {resultAnnouncement}
      </p>
    </div>
  );
}

interface FilterSearchProps {
  label: string;
  value: string;
  // Called after the person stops typing for `delayMs` (no search button, ekranlar.md § 14.1 "0,3 sn")
  onChange: (value: string) => void;
  delayMs?: number;
}

// Search box ("Egzersiz ara"): keeps the typed text itself and tells the page after a short pause; Enter tells it at once.
export function FilterSearch({ label, value, onChange, delayMs = 300 }: FilterSearchProps) {
  const [text, setText] = useState(value);
  const [seenValue, setSeenValue] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The last value this box reported itself: a different `value` coming in is a change from outside
  const emitted = useRef(value);
  // The page changed the value (e.g. "Filtreleri temizle"): follow it
  if (value !== seenValue) {
    setSeenValue(value);
    setText(value);
  }

  function cancelPending() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }

  // A pending report of old text must not overwrite a value that came from outside; none survives unmount
  useEffect(() => {
    if (value !== emitted.current) {
      cancelPending();
      emitted.current = value;
    }
  }, [value]);
  useEffect(() => cancelPending, []);

  function report(next: string) {
    cancelPending();
    emitted.current = next;
    setSeenValue(next);
    onChange(next);
  }

  function handleChange(next: string) {
    setText(next);
    cancelPending();
    timer.current = setTimeout(() => report(next), delayMs);
  }

  return (
    <SearchField
      value={text}
      onChange={handleChange}
      onSubmit={report}
      aria-label={label}
      className={styles.search}
    >
      <Label className="visually-hidden">{label}</Label>
      <span className={styles.searchIcon}>
        <Icon name="search" size={1.25} />
      </span>
      <Input className={styles.searchInput} placeholder={label} />
    </SearchField>
  );
}

export interface ChipOption {
  id: string;
  label: string;
  // Shown next to the label: "Onay bekleyen · 3"
  count?: number;
}

interface FilterChipsProps {
  // Group name read by screen readers ("Onay durumu")
  label: string;
  options: readonly ChipOption[];
  value: string;
  onChange: (id: string) => void;
}

// Status chips (`aria-pressed`): one is chosen; "Tümü" is the first option.
export function FilterChips({ label, options, value, onChange }: FilterChipsProps) {
  return (
    <div role="group" aria-label={label} className={styles.chips}>
      {options.map((option) => (
        <ToggleButton
          key={option.id}
          isSelected={option.id === value}
          onChange={() => onChange(option.id)}
          className={styles.chip}
        >
          {option.id === value ? <Icon name="check" size={1.25} /> : null}
          {option.count === undefined ? option.label : `${option.label} · ${option.count}`}
        </ToggleButton>
      ))}
    </div>
  );
}
