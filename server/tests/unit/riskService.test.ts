import { describe, expect, it } from 'vitest';
import { assessRisk, RiskInput } from '../../src/services/riskService';

function birthDateForAge(age: number) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - age);
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

const base: RiskInput = {
  birthDate: birthDateForAge(30),
  heightCm: 175,
  weightKg: 72,
  redFlags: [],
  painRegions: [{ regionCode: 'lower_back', severity: 4 }],
};

describe('assessRisk', () => {
  it('returns ok for a suitable profile', () => {
    expect(assessRisk(base)).toEqual({ level: 'ok', reasons: [] });
  });

  it('accepts a DECIMAL string weight', () => {
    expect(assessRisk({ ...base, weightKg: '72.0' }).level).toBe('ok');
  });

  describe('unassessable', () => {
    it('when there is no profile', () => {
      expect(assessRisk(null).level).toBe('unassessable');
    });
    it('when there is no pain region', () => {
      expect(assessRisk({ ...base, painRegions: [] }).level).toBe('unassessable');
    });
    it('when severity is 0 in all regions', () => {
      expect(assessRisk({ ...base, painRegions: [{ regionCode: 'knee', severity: 0 }] }).level).toBe('unassessable');
    });
    it('when height is invalid (BMI cannot be computed)', () => {
      expect(assessRisk({ ...base, heightCm: 0 }).level).toBe('unassessable');
    });
  });

  describe('riskli', () => {
    it.each<[string, Partial<RiskInput>]>([
      ['kırmızı bayrak', { redFlags: ['night_pain'] }],
      ['bilinmeyen kırmızı bayrak kodu', { redFlags: ['bilinmeyen_kod'] }],
      ['18 yaş altı', { birthDate: birthDateForAge(17) }],
      ['75 yaş üstü', { birthDate: birthDateForAge(76) }],
      ['VKİ < 16', { weightKg: 45 }],
      ['VKİ > 40', { weightKg: 130 }],
      ['ağrı ≥ 8', { painRegions: [{ regionCode: 'knee', severity: 8 }] }],
    ])('%s', (_name, override) => {
      const result = assessRisk({ ...base, ...override });
      expect(result.level).toBe('risky');
      expect(result.reasons.length).toBeGreaterThan(0);
    });

    it('lists several reasons together', () => {
      const result = assessRisk({ ...base, redFlags: ['fever'], painRegions: [{ regionCode: 'knee', severity: 9 }] });
      expect(result.reasons).toHaveLength(2);
    });
  });

  it('boundary values: age 75 and pain 7 are still ok', () => {
    const result = assessRisk({ ...base, birthDate: birthDateForAge(75), painRegions: [{ regionCode: 'knee', severity: 7 }] });
    expect(result.level).toBe('ok');
  });
});
