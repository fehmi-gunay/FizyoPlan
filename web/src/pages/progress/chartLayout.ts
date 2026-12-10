// Pure layout helpers of the line chart (tasarim-dili.md § 7.33). Positions are percentages of the plot area, so the
// drawing keeps its own size at every width and text size (no `viewBox` scaling).

export const AXIS_MAX = 10;
export const AXIS_TICKS: readonly number[] = [0, 5, 10];

// Vertical place of a 0-10 value: 10 at the top (0 %), 0 at the bottom (100 %)
export function yPercent(value: number): number {
  const clamped = Math.min(AXIS_MAX, Math.max(0, value));
  return 100 - (clamped / AXIS_MAX) * 100;
}

// Horizontal place of the i-th exercise day: days are evenly spaced (rest days have no column), one day sits in the middle
export function xPercent(index: number, count: number): number {
  if (count <= 1) return 50;
  return (index / (count - 1)) * 100;
}

// Which days get an axis label: every `step`-th day counted from the last one, so the last day is always written
export function labelIndices(count: number, step: number): number[] {
  const indices: number[] = [];
  for (let i = count - 1; i >= 0; i -= Math.max(1, step)) indices.push(i);
  return indices.reverse();
}

// Base step of the design: every day from 56 em, every second below 56 em, every fourth below 44 em
export function baseLabelStep(isWide: boolean, isMedium: boolean): number {
  if (isWide) return 1;
  return isMedium ? 2 : 4;
}

// Widens the step until labels of `labelWidthPx` fit between two written days (bigger text writes fewer labels)
export function fittingLabelStep(base: number, count: number, plotWidthPx: number, labelWidthPx: number): number {
  if (count <= 1 || plotWidthPx <= 0) return base;
  const pitch = plotWidthPx / (count - 1);
  return Math.max(base, Math.ceil(labelWidthPx / pitch));
}

// Pushes labels apart vertically (positions in %, top to bottom) so two series names at nearly equal heights do not
// overlap: the order is kept, each label moves half the missing distance.
export function spreadLabels(positions: readonly number[], minGap: number): number[] {
  const order = positions.map((_, i) => i).sort((a, b) => positions[a] - positions[b]);
  const result = [...positions];
  for (let k = 1; k < order.length; k += 1) {
    const upper = order[k - 1];
    const lower = order[k];
    const gap = result[lower] - result[upper];
    if (gap < minGap) {
      const shift = (minGap - gap) / 2;
      result[upper] -= shift;
      result[lower] += shift;
    }
  }
  return result;
}

// "2027-04-07" → { month: 3, day: 7 } (month 0-based); no Date object, so no time zone can move the day
export function parseDay(iso: string): { month: number; day: number } {
  const [, month, day] = iso.split('-');
  return { month: Number(month) - 1, day: Number(day) };
}
