// KAPSAM § 4.7 K-21: SUS score (Denklem 5) and the statistics of the scores (Denklem 6). Pure functions: no database,
// no clock. The t distribution is computed here (regularized incomplete beta, continued fraction), no dependency.

/** K-21: the t-test compares the mean with this value. */
export const SUS_BENCHMARK = 68;
/** K-21: the target number of answers (a note on the statistics page while n is below it). */
export const SUS_TARGET_N = 15;
/** K-21: significance level of the test. */
export const SUS_ALPHA = 0.05;

/** Denklem 5: `SUS = 2.5 x [sum over odd items (x - 1) + sum over even items (5 - x)]`, 0-100. Item 1 is index 0. */
export function susScore(answers: readonly number[]): number {
  if (answers.length !== 10 || answers.some((a) => !Number.isInteger(a) || a < 1 || a > 5)) {
    throw new RangeError('SUS needs exactly ten whole-number answers from 1 to 5');
  }
  let sum = 0;
  answers.forEach((answer, index) => {
    // index 0 = item 1 (odd item), index 1 = item 2 (even item)
    sum += index % 2 === 0 ? answer - 1 : 5 - answer;
  });
  return 2.5 * sum;
}

// ---- t distribution ---------------------------------------------------------------------------------------------

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

function logGamma(x: number): number {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - logGamma(1 - x);
  const z = x - 1;
  let a = LANCZOS[0]!;
  const t = z + 7.5;
  for (let i = 1; i < 9; i += 1) a += LANCZOS[i]! / (z + i);
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
}

/** Continued fraction of the incomplete beta function (modified Lentz). */
function betaContinuedFraction(a: number, b: number, x: number): number {
  const tiny = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < tiny) d = tiny;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 1000; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-15) break;
  }
  return h;
}

/** Regularized incomplete beta function I_x(a, b). */
function regularizedBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  // The fraction converges fast for x < (a + 1) / (a + b + 2); otherwise use the symmetry
  if (x < (a + 1) / (a + b + 2)) return (front * betaContinuedFraction(a, b, x)) / a;
  return 1 - (front * betaContinuedFraction(b, a, 1 - x)) / b;
}

/** Two-sided p-value of a t statistic with `df` degrees of freedom: P(|T| >= |t|) = I_{df/(df+t^2)}(df/2, 1/2). */
export function tTestTwoSidedP(t: number, df: number): number {
  if (!Number.isFinite(t) || !(df > 0)) throw new RangeError('t must be finite and df positive');
  if (t === 0) return 1;
  const p = regularizedBeta(df / (df + t * t), df / 2, 0.5);
  return Math.min(1, Math.max(0, p));
}

// ---- Denklem 6 --------------------------------------------------------------------------------------------------

export type SusResult = 'higher' | 'lower' | 'no_difference';

export interface SusStatistics {
  n: number;
  mean: number;
  /** Sample standard deviation (n - 1). */
  sd: number;
  df: number;
  /** `(mean - 68) / (sd / sqrt(n))`; null when sd is 0. */
  t: number | null;
  /** Two-sided p (H1: mu != 68); null when t is null. */
  p: number | null;
  /** At alpha 0.05, by the sign of t; null when p is null. */
  result: SusResult | null;
}

/** Denklem 6 over the SUS scores of every answer. Null while n < 2 (K-21). */
export function susStatistics(scores: readonly number[]): SusStatistics | null {
  const n = scores.length;
  if (n < 2) return null;
  const mean = scores.reduce((sum, s) => sum + s, 0) / n;
  const variance = scores.reduce((sum, s) => sum + (s - mean) ** 2, 0) / (n - 1);
  const sd = Math.sqrt(variance);
  const df = n - 1;
  // With every score equal the test is undefined (division by zero)
  if (sd === 0) return { n, mean, sd, df, t: null, p: null, result: null };
  const t = (mean - SUS_BENCHMARK) / (sd / Math.sqrt(n));
  const p = tTestTwoSidedP(t, df);
  const result: SusResult = p < SUS_ALPHA ? (t > 0 ? 'higher' : 'lower') : 'no_difference';
  return { n, mean, sd, df, t, p, result };
}

export interface SusBin {
  min: number;
  max: number;
  count: number;
}

const BIN_EDGES: readonly (readonly [number, number])[] = [
  [0, 49.9],
  [50, 59.9],
  [60, 69.9],
  [70, 79.9],
  [80, 89.9],
  [90, 100],
];

/** The six 10-point ranges, lower edge inclusive; a score of 100 is in the last one. */
export function susDistribution(scores: readonly number[]): SusBin[] {
  const bins = BIN_EDGES.map(([min, max]) => ({ min, max, count: 0 }));
  for (const score of scores) {
    const index = score >= 90 ? 5 : score >= 80 ? 4 : score >= 70 ? 3 : score >= 60 ? 2 : score >= 50 ? 1 : 0;
    bins[index]!.count += 1;
  }
  return bins;
}
