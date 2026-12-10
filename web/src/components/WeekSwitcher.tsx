import { Label, Radio, RadioGroup } from 'react-aria-components';
import { commonStrings } from '../strings/common.ts';
import { Icon } from './Icon.tsx';
import styles from './WeekSwitcher.module.css';

interface WeekSwitcherProps {
  // Selected week, 1-based
  value: number;
  onChange: (week: number) => void;
  // Number of weeks of the plan (4)
  weeks?: number;
  // Summary line under the segment (PL-5); PL-4 leaves both out
  range?: string;
  progress?: string;
}

// Week switcher (tasarim-dili.md § 7.29): segment "1. hafta" … "4. hafta" + optional summary line.
// The page keeps the chosen week in the address (`?hafta=3`) and passes `value` / `onChange`.
export function WeekSwitcher({ value, onChange, weeks = 4, range, progress }: WeekSwitcherProps) {
  const numbers = Array.from({ length: weeks }, (_, i) => i + 1);
  return (
    <div className={styles.root}>
      <RadioGroup
        value={String(value)}
        onChange={(v) => onChange(Number(v))}
        orientation="horizontal"
        className={styles.group}
      >
        <Label className={styles.label}>{commonStrings.week.label}</Label>
        <div className={styles.segments}>
          {numbers.map((n) => (
            <Radio key={n} value={String(n)} className={styles.segment}>
              {({ isSelected }) => (
                <>
                  {isSelected ? <Icon name="check" size={1.25} /> : null}
                  {commonStrings.week.option(n)}
                </>
              )}
            </Radio>
          ))}
        </div>
      </RadioGroup>
      {range || progress ? (
        <div className={styles.summary} aria-live="polite">
          {range ? <span className={styles.range}>{range}</span> : null}
          {progress ? <span className={styles.progress}>{progress}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
