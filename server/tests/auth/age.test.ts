import { describe, expect, it } from 'vitest';
import { ageOn, istanbulToday } from '../../src/auth/age.js';

// KAPSAM § 4.3 K-1: the age is computed from the birth date on the Europe/Istanbul calendar day.

describe('istanbulToday', () => {
  it('uses the Istanbul day, which is ahead of UTC late in the evening', () => {
    // 21:30 UTC on 14 March is 00:30 on 15 March in Istanbul (UTC+3)
    expect(istanbulToday(new Date('2027-03-14T21:30:00Z'))).toBe('2027-03-15');
  });

  it('keeps the same day earlier in the day', () => {
    expect(istanbulToday(new Date('2027-03-14T20:59:00Z'))).toBe('2027-03-14');
  });
});

describe('ageOn', () => {
  it('is 18 on the 18th birthday and 17 the day before', () => {
    expect(ageOn('2009-03-15', '2027-03-15')).toBe(18);
    expect(ageOn('2009-03-15', '2027-03-14')).toBe(17);
  });

  it('handles a 29 February birth date', () => {
    expect(ageOn('2008-02-29', '2026-02-28')).toBe(17);
    expect(ageOn('2008-02-29', '2026-03-01')).toBe(18);
  });
});
