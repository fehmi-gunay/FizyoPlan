import { describe, expect, it } from 'vitest';
import { SUS_BENCHMARK, susDistribution, susScore, susStatistics, tTestTwoSidedP } from '../../src/domain/clinical/index.js';

// K-21 🧪 Denklem 5 (score) and Denklem 6 (n, mean, s, t, p two-sided against 68).

describe('Denklem 5: SUS score', () => {
  it('best answers give 100 (odd items 5, even items 1)', () => {
    expect(susScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1])).toBe(100);
  });

  it('worst answers give 0 (odd items 1, even items 5)', () => {
    expect(susScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5])).toBe(0);
  });

  it('all 3 gives 50', () => {
    expect(susScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 3])).toBe(50);
  });

  it('all 1 gives 50 (odd 0 each, even 4 each: 2.5 x 20)', () => {
    expect(susScore([1, 1, 1, 1, 1, 1, 1, 1, 1, 1])).toBe(50);
  });

  it('all 5 gives 50 (odd 4 each, even 0 each)', () => {
    expect(susScore([5, 5, 5, 5, 5, 5, 5, 5, 5, 5])).toBe(50);
  });

  it('the doc example 4,2,4,1,4,2,5,2,4,2 gives 80', () => {
    // odd: 3+3+3+4+3 = 16; even: 3+4+3+3+3 = 16; 2.5 x 32 = 80
    expect(susScore([4, 2, 4, 1, 4, 2, 5, 2, 4, 2])).toBe(80);
  });

  it('a mixed example: item order matters (odd index 0 = item 1)', () => {
    // odd items (1,3,5,7,9): 4,3,5,2,4 -> 3+2+4+1+3 = 13; even (2,4,6,8,10): 2,3,1,2,4 -> 3+2+4+3+1 = 13; 2.5 x 26
    expect(susScore([4, 2, 3, 3, 5, 1, 2, 2, 4, 4])).toBe(65);
  });

  it('rejects a list that is not ten whole numbers 1-5', () => {
    expect(() => susScore([1, 2, 3])).toThrow(RangeError);
    expect(() => susScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 6])).toThrow(RangeError);
    expect(() => susScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 0])).toThrow(RangeError);
    expect(() => susScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 2.5])).toThrow(RangeError);
  });
});

describe('Denklem 6: two-sided p of the t distribution', () => {
  it('df 1 is closed form: p = 1 - (2/pi) atan|t|', () => {
    expect(tTestTwoSidedP(1, 1)).toBeCloseTo(0.5, 10);
    expect(tTestTwoSidedP(12.706204736, 1)).toBeCloseTo(0.05, 8);
    expect(tTestTwoSidedP(-3, 1)).toBeCloseTo(1 - (2 / Math.PI) * Math.atan(3), 10);
  });

  it('df 2 is closed form: p = 1 - |t| / sqrt(t^2 + 2)', () => {
    expect(tTestTwoSidedP(2, 2)).toBeCloseTo(1 - 2 / Math.sqrt(6), 10);
    expect(tTestTwoSidedP(0.7, 2)).toBeCloseTo(1 - 0.7 / Math.sqrt(0.49 + 2), 10);
  });

  it('df 3 is closed form', () => {
    const t = 1.5;
    const expected = 1 - (2 / Math.PI) * (Math.atan(t / Math.sqrt(3)) + (t * Math.sqrt(3)) / (t * t + 3));
    expect(tTestTwoSidedP(t, 3)).toBeCloseTo(expected, 10);
  });

  it('matches the printed critical values of the t table (two-sided 0.05)', () => {
    expect(tTestTwoSidedP(2.776445105, 4)).toBeCloseTo(0.05, 8);
    expect(tTestTwoSidedP(2.306004135, 8)).toBeCloseTo(0.05, 8);
    expect(tTestTwoSidedP(2.262157163, 9)).toBeCloseTo(0.05, 8);
    expect(tTestTwoSidedP(2.144786688, 14)).toBeCloseTo(0.05, 8);
    expect(tTestTwoSidedP(2.045229642, 29)).toBeCloseTo(0.05, 8);
  });

  it('matches the printed critical values for 0.01 and 0.001', () => {
    expect(tTestTwoSidedP(3.355387331, 8)).toBeCloseTo(0.01, 8);
    expect(tTestTwoSidedP(4.586893915, 10)).toBeCloseTo(0.001, 8);
  });

  it('t = 4, df = 8 gives p = 0.0040 (the contract example, 0.0039 rounded down there)', () => {
    expect(tTestTwoSidedP(4, 8)).toBeCloseTo(0.00396, 4);
  });

  it('t = 0 gives p = 1 and p is symmetric in the sign of t', () => {
    expect(tTestTwoSidedP(0, 10)).toBe(1);
    expect(tTestTwoSidedP(-2.1, 10)).toBe(tTestTwoSidedP(2.1, 10));
  });

  it('a very large t gives a p near 0 and stays inside [0, 1]', () => {
    const p = tTestTwoSidedP(1e6, 5);
    expect(p).toBeGreaterThanOrEqual(0);
    expect(p).toBeLessThan(1e-12);
  });
});

describe('Denklem 6: statistics of the scores', () => {
  it('n < 2 gives null (K-21: shown from n >= 2)', () => {
    expect(susStatistics([])).toBeNull();
    expect(susStatistics([80])).toBeNull();
  });

  it('computes mean, sample sd (n - 1), t against 68, df and p', () => {
    // scores 70, 75, 80, 85, 90: mean 80, deviations -10 -5 0 5 10 -> sum sq 250, s = sqrt(250/4) = 7.9057
    const stats = susStatistics([70, 75, 80, 85, 90])!;
    expect(stats.n).toBe(5);
    expect(stats.mean).toBeCloseTo(80, 10);
    expect(stats.sd).toBeCloseTo(Math.sqrt(62.5), 10);
    expect(stats.df).toBe(4);
    expect(stats.t).toBeCloseTo((80 - SUS_BENCHMARK) / (Math.sqrt(62.5) / Math.sqrt(5)), 10);
    // t = 12 / 3.5355 = 3.3941; two-sided p for df 4 is 0.0275 (closed form checked below)
    expect(stats.p).toBeCloseTo(tTestTwoSidedP(stats.t!, 4), 12);
    expect(stats.p!).toBeGreaterThan(0.02);
    expect(stats.p!).toBeLessThan(0.03);
    expect(stats.result).toBe('higher');
  });

  it('result is "lower" when significant and the mean is below 68', () => {
    const stats = susStatistics([50, 52.5, 55, 57.5, 60])!;
    expect(stats.t!).toBeLessThan(0);
    expect(stats.result).toBe('lower');
  });

  it('result is "no_difference" when p >= 0.05', () => {
    const stats = susStatistics([60, 70, 75, 65])!;
    expect(stats.p!).toBeGreaterThanOrEqual(0.05);
    expect(stats.result).toBe('no_difference');
  });

  it('s = 0 gives t, p and result null (the test is undefined)', () => {
    const stats = susStatistics([75, 75, 75])!;
    expect(stats.mean).toBe(75);
    expect(stats.sd).toBe(0);
    expect(stats.df).toBe(2);
    expect(stats.t).toBeNull();
    expect(stats.p).toBeNull();
    expect(stats.result).toBeNull();
  });

  it('n = 2 works (df 1)', () => {
    const stats = susStatistics([60, 80])!;
    expect(stats.df).toBe(1);
    expect(stats.mean).toBe(70);
    expect(stats.sd).toBeCloseTo(Math.sqrt(200), 10);
  });
});

describe('SUS distribution (10-point ranges)', () => {
  it('counts into six ranges, lower edge inclusive, and the counts add up to n', () => {
    const bins = susDistribution([0, 49.9, 50, 59.9, 60, 69.9, 70, 79.9, 80, 89.9, 90, 100, 100]);
    expect(bins.map((b) => b.count)).toEqual([2, 2, 2, 2, 2, 3]);
    expect(bins.map((b) => [b.min, b.max])).toEqual([
      [0, 49.9],
      [50, 59.9],
      [60, 69.9],
      [70, 79.9],
      [80, 89.9],
      [90, 100],
    ]);
  });

  it('a score of 80 is in 80-89.9 and 100 is in 90-100', () => {
    expect(susDistribution([80]).map((b) => b.count)).toEqual([0, 0, 0, 0, 1, 0]);
    expect(susDistribution([100]).map((b) => b.count)).toEqual([0, 0, 0, 0, 0, 1]);
  });
});
