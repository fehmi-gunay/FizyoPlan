import { describe, expect, it } from 'vitest';
import { evaluateSuspension } from '../../src/domain/clinical/k13-suspension.js';
import type { ClinicalRule, PlanStatus } from '../../src/domain/clinical/types.js';
import { redFlagRule, thresholdRule } from './fixtures.js';

// Draft values of KAPSAM § 7 (θa = 7, θz = 9) as fixture data; the function reads them from the rules.
const rules = [redFlagRule('groin_numbness'), thresholdRule(7, 9)];

function evaluate(pain: number, difficulty: number, overrides: { rules?: ClinicalRule[] | null; planStatus?: PlanStatus } = {}) {
  return evaluateSuspension({
    planStatus: overrides.planStatus ?? 'active',
    pain,
    difficulty,
    rules: overrides.rules === undefined ? rules : overrides.rules,
  });
}

describe('K-13 suspension (Denklem 2)', () => {
  it('K-13 suspends when pain ≥ θa (pain equal to θa)', () => {
    expect(evaluate(7, 0)).toEqual({ kind: 'suspend', triggers: ['pain'] });
  });

  it('K-13 suspends when pain is above θa', () => {
    expect(evaluate(10, 0)).toEqual({ kind: 'suspend', triggers: ['pain'] });
  });

  it('K-13 does not suspend when pain is just below θa and difficulty is below θz', () => {
    expect(evaluate(6, 8)).toEqual({ kind: 'continue' });
  });

  it('K-13 suspends when difficulty ≥ θz (difficulty equal to θz)', () => {
    expect(evaluate(0, 9)).toEqual({ kind: 'suspend', triggers: ['difficulty'] });
  });

  it('K-13 does not suspend when difficulty is just below θz', () => {
    expect(evaluate(0, 8)).toEqual({ kind: 'continue' });
  });

  it('K-13 names both triggers when pain and difficulty cross', () => {
    expect(evaluate(8, 10)).toEqual({ kind: 'suspend', triggers: ['pain', 'difficulty'] });
  });

  it('K-13 does not suspend at the lowest feedback (0 and 0)', () => {
    expect(evaluate(0, 0)).toEqual({ kind: 'continue' });
  });

  it('K-13 reads θa and θz from the threshold rule, not from code', () => {
    const strict = [redFlagRule('x'), thresholdRule(3, 4)];
    expect(evaluate(3, 0, { rules: strict }).kind).toBe('suspend');
    expect(evaluate(2, 3, { rules: strict }).kind).toBe('continue');
    expect(evaluate(2, 4, { rules: strict }).kind).toBe('suspend');
  });

  it('K-13 uses the threshold rule with the highest version', () => {
    const versions = [thresholdRule(7, 9, 1, 1), thresholdRule(5, 9, 2, 2)];
    expect(evaluate(5, 0, { rules: versions }).kind).toBe('suspend');
  });

  it('K-13 suspends only an active plan: any other state is ERR_INVALID_STATE', () => {
    const others: PlanStatus[] = ['pending_approval', 'suspended', 'under_review', 'completed', 'terminated'];
    for (const planStatus of others) {
      expect(evaluate(10, 10, { planStatus })).toEqual({ kind: 'invalid_state', code: 'ERR_INVALID_STATE' });
    }
  });

  it.each([
    ['pain below 0', -1, 5],
    ['pain above 10', 11, 5],
    ['difficulty below 0', 5, -1],
    ['difficulty above 10', 5, 11],
    ['fractional pain', 5.5, 5],
    ['fractional difficulty', 5, 5.5],
    ['pain NaN', Number.NaN, 5],
  ])('K-13 rejects feedback that is not a whole number 0-10 (%s)', (_name, pain, difficulty) => {
    expect(evaluate(pain, difficulty)).toEqual({ kind: 'invalid_input', code: 'ERR_INVALID_INPUT' });
  });

  // Fehmi, 2026-12-07: a missing or malformed threshold rule suspends the plan and the feedback is saved.
  const unreadable = { kind: 'suspend', triggers: [], reason: 'threshold_unreadable' };

  it('K-13 suspends with reason threshold_unreadable when there is no threshold rule', () => {
    expect(evaluate(0, 0, { rules: null })).toEqual(unreadable);
    expect(evaluate(0, 0, { rules: [] })).toEqual(unreadable);
    expect(evaluate(0, 0, { rules: [redFlagRule('x')] })).toEqual(unreadable);
  });

  it('K-13 suspends with reason threshold_unreadable when the newest threshold rule is malformed (no fallback to an older one)', () => {
    const broken: ClinicalRule = { id: 3, type: 'threshold', version: 2, condition: {}, constraint: { painThreshold: 'high' } };
    expect(evaluate(0, 0, { rules: [thresholdRule(7, 9, 1, 1), broken] })).toEqual(unreadable);
  });

  it('K-13 still rejects feedback outside 0-10 before looking at the threshold rule', () => {
    expect(evaluate(11, 0, { rules: null })).toEqual({ kind: 'invalid_input', code: 'ERR_INVALID_INPUT' });
  });

  it('K-13 still requires an active plan when the threshold rule is unreadable', () => {
    expect(evaluate(0, 0, { rules: null, planStatus: 'suspended' })).toEqual({
      kind: 'invalid_state',
      code: 'ERR_INVALID_STATE',
    });
  });

  it.each([
    ['θa above 10', 70, 9],
    ['θz above 10', 7, 90],
    ['negative θa', -1, 9],
    ['fractional θz', 7, 8.5],
    ['NaN θa', Number.NaN, 9],
  ])('K-13 a threshold that is not a whole number 0-10 makes the rule malformed and suspends (%s)', (_name, a, z) => {
    expect(evaluate(0, 0, { rules: [thresholdRule(a, z)] })).toEqual(unreadable);
  });

  it('K-13 accepts thresholds at 0 and 10', () => {
    expect(evaluate(0, 0, { rules: [thresholdRule(0, 0)] }).kind).toBe('suspend');
    expect(evaluate(9, 9, { rules: [thresholdRule(10, 10)] }).kind).toBe('continue');
  });

  it('K-13 two threshold rules with the same highest version: the stricter (smaller) value of each θ wins', () => {
    const rulesSame = [thresholdRule(7, 6, 2, 1), thresholdRule(5, 9, 2, 2)];
    expect(evaluate(5, 0, { rules: rulesSame }).kind).toBe('suspend'); // θa = 5
    expect(evaluate(0, 6, { rules: rulesSame }).kind).toBe('suspend'); // θz = 6
    expect(evaluate(4, 5, { rules: rulesSame }).kind).toBe('continue');
  });

  it('K-13 suspends (unreadable) when one of the rules with the highest version is malformed', () => {
    const broken: ClinicalRule = { id: 3, type: 'threshold', version: 2, condition: {}, constraint: {} };
    expect(evaluate(0, 0, { rules: [thresholdRule(7, 9, 2, 1), broken] })).toEqual(unreadable);
  });

  it.each([
    ['NaN', Number.NaN],
    ['0', 0],
    ['fractional', 1.5],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['negative', -1],
  ])('K-13 a threshold rule with version %s makes the thresholds unreadable: suspends, never continues', (_name, version) => {
    expect(evaluate(10, 10, { rules: [thresholdRule(7, 9, version, 1)] })).toEqual(unreadable);
  });

  it('K-13 one threshold rule with a NaN version among valid ones makes the thresholds unreadable', () => {
    const rulesNaN = [thresholdRule(7, 9, 1, 1), thresholdRule(7, 9, Number.NaN, 2)];
    expect(evaluate(10, 10, { rules: rulesNaN })).toEqual(unreadable);
    expect(evaluate(0, 0, { rules: rulesNaN })).toEqual(unreadable);
  });
});
