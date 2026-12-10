import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { addDays, isDayKey, oneYearBefore, todayInIstanbul } from './format.ts';

// Filters, sorting and the page number live in the address (ekranlar.md § 14: back button and sharing work). The
// slugs are Turkish like the page addresses; the API gets its own keys through the maps below.

export const PAGE_SIZE = 20;

export function readPage(params: URLSearchParams): number {
  const page = Number(params.get('sayfa'));
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

// Reads one value of a closed set from the address; anything else is the default
export function readChoice<T extends string>(params: URLSearchParams, name: string, allowed: readonly T[], fallback: T): T {
  const value = params.get(name);
  return allowed.includes(value as T) ? (value as T) : fallback;
}

// `changes`: a name with a value sets it, `null` or '' removes it (the default). A change of a filter goes back to
// page 1 unless the change itself is the page.
export function useParamSetter() {
  const [, setParams] = useSearchParams();
  return useCallback(
    (changes: Record<string, string | null>, options?: { replace?: boolean }) => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [name, value] of Object.entries(changes)) {
            if (value === null || value === '') next.delete(name);
            else next.set(name, value);
          }
          if (!('sayfa' in changes)) next.delete('sayfa');
          return next;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setParams],
  );
}

export function pageRange(page: number, pageSize: number, total: number): { from: number; to: number; pageCount: number } {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return { from: total === 0 ? 0 : (page - 1) * pageSize + 1, to: Math.min(page * pageSize, total), pageCount };
}

// ---- date range of AD-4 (tasarim-dili.md § 7.39), address `?tarih=` ----------------------------------------------

export type RangePreset = 'today' | 'week' | 'month' | 'year';
export const RANGE_SLUGS: Record<RangePreset, string> = { today: 'bugun', week: '7gun', month: '30gun', year: '1yil' };
export const DEFAULT_PRESET: RangePreset = 'week';

export interface DayRange {
  from: string;
  to: string;
}

// A preset as calendar days: "Son 7 gün" is today and the six days before (both included)
export function presetRange(preset: RangePreset, today: string): DayRange {
  switch (preset) {
    case 'today':
      return { from: today, to: today };
    case 'week':
      return { from: addDays(today, -6), to: today };
    case 'month':
      return { from: addDays(today, -29), to: today };
    case 'year':
      return { from: oneYearBefore(today), to: today };
  }
}

export type DateSelection = { kind: 'preset'; preset: RangePreset } | { kind: 'custom'; range: DayRange };

// `?tarih=7gun` or `?tarih=2027-04-01..2027-04-07`; anything else is the default "Son 7 gün"
export function parseDateParam(value: string | null): DateSelection {
  if (value) {
    for (const preset of Object.keys(RANGE_SLUGS) as RangePreset[]) {
      if (RANGE_SLUGS[preset] === value) return { kind: 'preset', preset };
    }
    const [from, to, ...rest] = value.split('..');
    if (from && to && rest.length === 0 && isDayKey(from) && isDayKey(to)) return { kind: 'custom', range: { from, to } };
  }
  return { kind: 'preset', preset: DEFAULT_PRESET };
}

export function dateParam(selection: DateSelection): string | null {
  if (selection.kind === 'custom') return `${selection.range.from}..${selection.range.to}`;
  return selection.preset === DEFAULT_PRESET ? null : RANGE_SLUGS[selection.preset];
}

export function selectionRange(selection: DateSelection, today: string = todayInIstanbul()): DayRange {
  return selection.kind === 'custom' ? selection.range : presetRange(selection.preset, today);
}

export type RangeError = 'endBeforeStart' | 'tooOld' | 'inFuture' | 'incomplete';

// The checks of § 7.39: both days there, end not before start, not older than a year, not after today
export function checkRange(start: string, end: string, today: string = todayInIstanbul()): RangeError | null {
  if (!isDayKey(start) || !isDayKey(end)) return 'incomplete';
  if (end < start) return 'endBeforeStart';
  if (start < oneYearBefore(today)) return 'tooOld';
  if (end > today) return 'inFuture';
  return null;
}
