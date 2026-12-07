import { afterEach, describe, expect, it, vi } from 'vitest';
import { assessRisk } from '../../src/domain/clinical/k4-risk-assessment.js';
import { makeSurvey, redFlagRule, thresholdRule } from './fixtures.js';

const rules = [redFlagRule('groin_numbness', 1, 1), redFlagRule('bladder_control_loss', 1, 2), thresholdRule()];

describe('K-4 risk assessment', () => {
  it('K-4 is eligible without red flags, surgery or trauma', () => {
    expect(assessRisk(makeSurvey(), rules)).toEqual({ kind: 'eligible' });
  });

  it('K-4 is risky when a selected red flag matches a red_flag rule', () => {
    const result = assessRisk(makeSurvey({ redFlags: ['groin_numbness'] }), rules);
    expect(result).toEqual({ kind: 'risky', reasons: [{ type: 'red_flag', symptom: 'groin_numbness' }] });
  });

  it('K-4 matches the red-flag symptoms that come in as data, not a fixed list', () => {
    const custom = [redFlagRule('night_pain')];
    expect(assessRisk(makeSurvey({ redFlags: ['night_pain'] }), custom).kind).toBe('risky');
    expect(assessRisk(makeSurvey({ redFlags: ['groin_numbness'] }), custom).kind).toBe('unassessable'); // not in this data
  });

  it.each([
    ['upper case', 'GROIN_NUMBNESS'],
    ['mixed case', 'Groin_Numbness'],
    ['trailing space', 'groin_numbness '],
    ['leading space', '  groin_numbness'],
  ])('K-4 matches a red flag ignoring case and surrounding spaces (%s)', (_name, symptom) => {
    expect(assessRisk(makeSurvey({ redFlags: [symptom] }), rules)).toEqual({
      kind: 'risky',
      reasons: [{ type: 'red_flag', symptom: 'groin_numbness' }],
    });
  });

  it('K-4 matches when the rule itself has different case or spaces', () => {
    const odd = [redFlagRule(' Night_Pain ')];
    expect(assessRisk(makeSurvey({ redFlags: ['night_pain'] }), odd).kind).toBe('risky');
  });

  it('K-4 matches composed and decomposed Unicode forms of the same symptom (NFC)', () => {
    const rule = [redFlagRule('ş')]; // ş as one character
    const decomposed = 'ş'; // s + combining cedilla, the same letter written as two code points
    expect(assessRisk(makeSurvey({ redFlags: [decomposed] }), rule).kind).toBe('risky');
  });

  it('K-4 reports a symptom once even when the survey lists it twice in different spellings', () => {
    const result = assessRisk(makeSurvey({ redFlags: ['groin_numbness', 'Groin_Numbness '] }), rules);
    expect(result).toEqual({ kind: 'risky', reasons: [{ type: 'red_flag', symptom: 'groin_numbness' }] });
  });

  it('K-4 is risky when recent surgery = yes', () => {
    expect(assessRisk(makeSurvey({ recentSurgery: true }), rules)).toEqual({
      kind: 'risky',
      reasons: [{ type: 'recent_surgery' }],
    });
  });

  it('K-4 is risky when trauma history = yes', () => {
    expect(assessRisk(makeSurvey({ traumaHistory: true }), rules)).toEqual({
      kind: 'risky',
      reasons: [{ type: 'trauma_history' }],
    });
  });

  it('K-4 lists every reason when several apply', () => {
    const result = assessRisk(
      makeSurvey({ redFlags: ['groin_numbness', 'bladder_control_loss'], recentSurgery: true, traumaHistory: true }),
      rules,
    );
    expect(result).toEqual({
      kind: 'risky',
      reasons: [
        { type: 'red_flag', symptom: 'groin_numbness' },
        { type: 'red_flag', symptom: 'bladder_control_loss' },
        { type: 'recent_surgery' },
        { type: 'trauma_history' },
      ],
    });
  });

  // Fehmi, 2026-12-07: a selected red flag that no red_flag rule names is a data problem for the expert, not "no risk".
  it('K-4 is unassessable with ERR_RULE_NOT_FOUND when a selected red flag is in no red_flag rule', () => {
    expect(assessRisk(makeSurvey({ redFlags: ['unlisted_symptom'] }), rules)).toEqual({
      kind: 'unassessable',
      reason: 'rule_not_found',
      code: 'ERR_RULE_NOT_FOUND',
    });
  });

  it('K-4 compares the unlisted red flag after normalising (a listed symptom in other case is not unlisted)', () => {
    expect(assessRisk(makeSurvey({ redFlags: ['GROIN_NUMBNESS '] }), rules).kind).toBe('risky');
  });

  it('K-4 stays risky when one selected red flag matches and another is unlisted (the referral is the safer answer)', () => {
    const result = assessRisk(makeSurvey({ redFlags: ['unlisted_symptom', 'groin_numbness'] }), rules);
    expect(result).toEqual({ kind: 'risky', reasons: [{ type: 'red_flag', symptom: 'groin_numbness' }] });
  });

  it('K-4 stays risky with recent surgery even when a selected red flag is unlisted', () => {
    expect(assessRisk(makeSurvey({ redFlags: ['unlisted_symptom'], recentSurgery: true }), rules).kind).toBe('risky');
  });

  it('K-4 is unassessable when the survey is missing', () => {
    expect(assessRisk(null, rules)).toEqual({ kind: 'unassessable', reason: 'survey_missing' });
    expect(assessRisk(undefined, rules)).toEqual({ kind: 'unassessable', reason: 'survey_missing' });
  });

  it.each([
    ['age 17', { age: 17 }],
    ['age 101', { age: 101 }],
    ['height 99', { heightCm: 99 }],
    ['height 251', { heightCm: 251 }],
    ['weight 29', { weightKg: 29 }],
    ['weight 301', { weightKg: 301 }],
    ['non-numeric height', { heightCm: Number.NaN }],
    ['no pain region', { painRegions: [] }],
    ['unknown pain region', { painRegions: ['hip' as never] }],
    ['unknown activity level', { activityLevel: 'extreme' as never }],
  ])('K-4 is unassessable when the survey is invalid (%s)', (_name, overrides) => {
    expect(assessRisk(makeSurvey(overrides), rules)).toEqual({ kind: 'unassessable', reason: 'survey_invalid' });
  });

  it('K-4 accepts the limits of § 6 (age 18 and 100, height 100 and 250, weight 30 and 300)', () => {
    expect(assessRisk(makeSurvey({ age: 18, heightCm: 100, weightKg: 30 }), rules).kind).toBe('eligible');
    expect(assessRisk(makeSurvey({ age: 100, heightCm: 250, weightKg: 300 }), rules).kind).toBe('eligible');
  });

  it('K-4 is unassessable with ERR_RULE_NOT_FOUND when the rules cannot be read', () => {
    const expected = { kind: 'unassessable', reason: 'rule_not_found', code: 'ERR_RULE_NOT_FOUND' };
    expect(assessRisk(makeSurvey(), null)).toEqual(expected);
    expect(assessRisk(makeSurvey(), [])).toEqual(expected);
  });

  it('K-4 is unassessable when there is no red_flag rule at all (a threshold rule alone is not a risk list)', () => {
    expect(assessRisk(makeSurvey(), [thresholdRule()])).toEqual({
      kind: 'unassessable',
      reason: 'rule_not_found',
      code: 'ERR_RULE_NOT_FOUND',
    });
  });

  it('K-4 is unassessable when a red_flag rule is malformed', () => {
    const broken = { id: 9, type: 'red_flag' as const, version: 1, condition: { nope: 1 }, constraint: {} };
    expect(assessRisk(makeSurvey(), [redFlagRule('groin_numbness'), broken])).toEqual({
      kind: 'unassessable',
      reason: 'rule_not_found',
      code: 'ERR_RULE_NOT_FOUND',
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('K-4 does not read the clock: the result is the same at two different system times', () => {
    const survey = makeSurvey({ redFlags: ['groin_numbness'] });
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-01T00:00:00Z'));
    const first = assessRisk(survey, rules);
    vi.setSystemTime(new Date('2031-06-15T12:00:00Z'));
    expect(assessRisk(survey, rules)).toEqual(first);
  });

  it('K-4 matches a red flag with Turkish İ, I and i spelled differently', () => {
    const turkish = [redFlagRule('gece ateşi')];
    expect(assessRisk(makeSurvey({ redFlags: ['GECE ATEŞİ'] }), turkish).kind).toBe('risky');
    const dotted = [redFlagRule('İLERLEYEN GÜÇSÜZLÜK')];
    expect(assessRisk(makeSurvey({ redFlags: ['ilerleyen güçsüzlük'] }), dotted).kind).toBe('risky');
  });

  it('K-4 matches İDRAR_KAÇIRMA with idrar_kaçırma (dotless ı folds to i)', () => {
    const rule = [redFlagRule('İDRAR_KAÇIRMA')];
    expect(assessRisk(makeSurvey({ redFlags: ['idrar_kaçırma'] }), rule).kind).toBe('risky');
    expect(assessRisk(makeSurvey({ redFlags: ['idrar_kaçirma'] }), rule).kind).toBe('risky');
  });

  // Fehmi, 2026-12-07 (b): surgery or trauma refer even when the red-flag rules cannot be read.
  it.each([
    ['no rules', null],
    ['empty rules', []],
    ['only a threshold rule', [thresholdRule()]],
    ['a malformed red_flag rule', [{ id: 9, type: 'red_flag' as const, version: 1, condition: {}, constraint: {} }]],
  ])('K-4 recent surgery is risky even when the red-flag rules cannot be read (%s)', (_name, unreadable) => {
    expect(assessRisk(makeSurvey({ recentSurgery: true }), unreadable)).toEqual({
      kind: 'risky',
      reasons: [{ type: 'recent_surgery' }],
    });
  });

  it('K-4 trauma history is risky even when the red-flag rules cannot be read', () => {
    expect(assessRisk(makeSurvey({ traumaHistory: true }), null)).toEqual({
      kind: 'risky',
      reasons: [{ type: 'trauma_history' }],
    });
  });

  it('K-4 surgery and trauma are both reported when the rules cannot be read', () => {
    expect(assessRisk(makeSurvey({ recentSurgery: true, traumaHistory: true }), [])).toEqual({
      kind: 'risky',
      reasons: [{ type: 'recent_surgery' }, { type: 'trauma_history' }],
    });
  });

  it('K-4 stays unassessable when the rules cannot be read and there is no surgery or trauma (a red flag needs the rules)', () => {
    expect(assessRisk(makeSurvey({ redFlags: ['groin_numbness'] }), null)).toEqual({
      kind: 'unassessable',
      reason: 'rule_not_found',
      code: 'ERR_RULE_NOT_FOUND',
    });
  });

  it('K-4 an invalid survey is unassessable even when surgery = yes and the rules cannot be read', () => {
    expect(assessRisk(makeSurvey({ recentSurgery: true, age: 12 }), null)).toEqual({
      kind: 'unassessable',
      reason: 'survey_invalid',
    });
  });

  // Fehmi, 2026-12-07 (d): lists that are not arrays of strings make the survey invalid instead of throwing.
  it.each([
    ['redFlags undefined', { redFlags: undefined }],
    ['redFlags null', { redFlags: null }],
    ['redFlags a string', { redFlags: 'groin_numbness' }],
    ['redFlags with a number', { redFlags: [1] }],
    ['redFlags with null', { redFlags: [null] }],
    ['chronicConditions undefined', { chronicConditions: undefined }],
    ['chronicConditions with an object', { chronicConditions: [{}] }],
    ['painRegions undefined', { painRegions: undefined }],
    ['painRegions with a number', { painRegions: [3] }],
  ])('K-4 does not throw on a malformed list and gives survey_invalid (%s)', (_name, broken) => {
    const survey = { ...makeSurvey(), ...broken } as never;
    expect(assessRisk(survey, rules)).toEqual({ kind: 'unassessable', reason: 'survey_invalid' });
  });
});
