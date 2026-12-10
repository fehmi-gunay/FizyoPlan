import { useId, useState } from 'react';
import { Icon } from '../../components/Icon.tsx';
import { SelectField } from '../../components/panel/SelectField.tsx';
import { tr } from '../../strings/tr.ts';
import styles from './AdminPage.module.css';
import { formatDay, oneYearBefore } from './format.ts';
import {
  checkRange,
  dateParam,
  selectionRange,
  type DateSelection,
  type RangeError,
  type RangePreset,
} from './listParams.ts';

const t = tr.admin.logs;

type Choice = RangePreset | 'custom';
const choices: readonly Choice[] = ['today', 'week', 'month', 'year', 'custom'];

interface DateRangeFilterProps {
  // The last valid selection (it lives in the address)
  selection: DateSelection;
  // Today in Istanbul, "YYYY-MM-DD": the latest day and the base of the one-year limit
  today: string;
  onChange: (selection: DateSelection) => void;
}

// Date range filter (tasarim-dili.md § 7.39): "Tarih: Son 7 gün" list; "Tarih aralığı…" shows two date fields. The
// table updates only when both days are valid; with an error the address keeps the last valid range.
export function DateRangeFilter({ selection, today, onChange }: DateRangeFilterProps) {
  const errorId = useId();
  const key = dateParam(selection) ?? '';
  const current = selectionRange(selection, today);
  const [seenKey, setSeenKey] = useState(key);
  const [custom, setCustom] = useState(selection.kind === 'custom');
  const [start, setStart] = useState(current.from);
  const [end, setEnd] = useState(current.to);

  // The address changed from outside (a preset, "Filtreleri temizle", the back button): follow it
  if (key !== seenKey) {
    setSeenKey(key);
    setCustom(selection.kind === 'custom');
    setStart(current.from);
    setEnd(current.to);
  }

  const problem: RangeError | null = custom && start !== '' && end !== '' ? checkRange(start, end, today) : null;
  const message =
    problem === 'endBeforeStart'
      ? t.range.endBeforeStart
      : problem === 'tooOld'
        ? t.range.tooOld(formatDay(oneYearBefore(today)))
        : problem === 'inFuture'
          ? t.range.inFuture
          : null;

  function apply(nextStart: string, nextEnd: string) {
    setStart(nextStart);
    setEnd(nextEnd);
    if (nextStart === '' || nextEnd === '') return;
    if (checkRange(nextStart, nextEnd, today) === null) {
      onChange({ kind: 'custom', range: { from: nextStart, to: nextEnd } });
    }
  }

  function choose(value: string) {
    if (!choices.includes(value as Choice)) return;
    if (value === 'custom') {
      // The fields come filled with the range shown so far
      setCustom(true);
      setStart(current.from);
      setEnd(current.to);
      return;
    }
    setCustom(false);
    onChange({ kind: 'preset', preset: value as RangePreset });
  }

  const selected: Choice = custom ? 'custom' : selection.kind === 'preset' ? selection.preset : 'custom';
  const describedBy = message ? errorId : undefined;
  const earliest = oneYearBefore(today);

  return (
    <>
      <SelectField
        variant="filter"
        label={t.dateFilter}
        value={selected}
        options={choices.map((value) => ({ value, label: t.ranges[value] }))}
        onChange={choose}
      />
      {custom ? (
        <fieldset className={styles.range}>
          <legend className="visually-hidden">{t.range.legend}</legend>
          <label className={styles.rangeField}>
            <span className={styles.rangeLabel}>{t.range.start}</span>
            <input
              type="date"
              className={styles.rangeInput}
              value={start}
              min={earliest}
              max={today}
              aria-invalid={message ? true : undefined}
              aria-describedby={describedBy}
              onChange={(event) => apply(event.target.value, end)}
            />
          </label>
          <span className={styles.rangeBetween} aria-hidden="true">
            {t.range.between}
          </span>
          <label className={styles.rangeField}>
            <span className={styles.rangeLabel}>{t.range.end}</span>
            <input
              type="date"
              className={styles.rangeInput}
              value={end}
              min={earliest}
              max={today}
              aria-invalid={message ? true : undefined}
              aria-describedby={describedBy}
              onChange={(event) => apply(start, event.target.value)}
            />
          </label>
          {message ? (
            <p id={errorId} className={styles.rangeError}>
              <Icon name="error" size={1.25} />
              <span>{message}</span>
            </p>
          ) : null}
        </fieldset>
      ) : null}
    </>
  );
}
