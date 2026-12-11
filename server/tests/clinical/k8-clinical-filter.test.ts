import { describe, expect, it } from 'vitest';
import { effectiveLimits } from '../../src/domain/clinical/limits.js';
import { filterSuggestions } from '../../src/domain/clinical/k8-clinical-filter.js';
import {
  intensityRule,
  makeExercise,
  makeSuggestion,
  makeSurvey,
  redFlagRule,
  thresholdRule,
} from './fixtures.js';

const rules = [redFlagRule('groin_numbness'), thresholdRule()];
const exercise = makeExercise(); // a reps exercise: sets 1-3, reps 5-15, no duration range
const timedExercise = makeExercise({ id: 2, measure: 'duration', repsMin: null, repsMax: null, durationMin: 30, durationMax: 120 });
const timedSuggestion = (overrides: Partial<ReturnType<typeof makeSuggestion>> = {}) =>
  makeSuggestion({ exerciseId: 2, reps: null, durationSeconds: 60, ...overrides });

function run(
  suggestions = [makeSuggestion()],
  overrides: Partial<Parameters<typeof filterSuggestions>[0]> = {},
) {
  return filterSuggestions({
    suggestions,
    exercises: [exercise],
    survey: makeSurvey(),
    rules,
    ...overrides,
  });
}

describe('K-8 clinical filter (Denklem 1)', () => {
  it('K-8 keeps a suggestion that satisfies every condition', () => {
    const suggestion = makeSuggestion();
    expect(run([suggestion])).toEqual({ kind: 'ok', accepted: [suggestion], droppedCount: 0, ruleVersion: 1 });
  });

  it('K-8 drops a suggestion for an exercise that is not approved', () => {
    const result = run([makeSuggestion()], { exercises: [makeExercise({ approved: false })] });
    expect(result).toEqual({ kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' });
  });

  it('K-8 drops a suggestion whose exercise region is not a pain region', () => {
    const result = run([makeSuggestion()], { survey: makeSurvey({ painRegions: ['knee'] }) });
    expect(result).toEqual({ kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' });
  });

  it('K-8 drops a suggestion whose exercise contraindications meet a chronic condition of the user', () => {
    const result = run([makeSuggestion()], {
      exercises: [makeExercise({ contraindications: ['osteoporosis'] })],
      survey: makeSurvey({ chronicConditions: ['osteoporosis'] }),
    });
    expect(result).toEqual({ kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' });
  });

  it('K-8 drops a suggestion for an exercise that is not in the library', () => {
    const result = run([makeSuggestion({ exerciseId: 999 })]);
    expect(result).toEqual({ kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' });
  });

  it.each([
    ['sets at smin', { sets: 1 }, true],
    ['sets at smax', { sets: 3 }, true],
    ['sets below smin', { sets: 0 }, false],
    ['sets above smax', { sets: 4 }, false],
    ['reps at rmin', { reps: 5 }, true],
    ['reps at rmax', { reps: 15 }, true],
    ['reps below rmin', { reps: 4 }, false],
    ['reps above rmax', { reps: 16 }, false],
    ['reps missing for a reps exercise', { reps: null }, false],
  ])('K-8 limits are inclusive: %s', (_name, overrides, kept) => {
    const other = makeSuggestion({ day: 2 }); // always valid, so "none remaining" never hides the result
    const result = run([makeSuggestion(overrides), other]);
    expect(result).toMatchObject({ kind: 'ok', droppedCount: kept ? 0 : 1 });
  });

  it.each([
    ['sets at smin', { sets: 1 }, true],
    ['sets above smax', { sets: 4 }, false],
    ['duration at dmin', { durationSeconds: 30 }, true],
    ['duration at dmax', { durationSeconds: 120 }, true],
    ['duration below dmin', { durationSeconds: 29 }, false],
    ['duration above dmax', { durationSeconds: 121 }, false],
    ['duration missing for a timed exercise', { durationSeconds: null }, false],
  ])('K-8 a timed exercise is checked on sets and duration: %s', (_name, overrides, kept) => {
    const other = timedSuggestion({ day: 2 });
    const result = run([timedSuggestion(overrides), other], { exercises: [timedExercise] });
    expect(result).toMatchObject({ kind: 'ok', droppedCount: kept ? 0 : 1 });
  });

  it('K-8 ignores the value of the measure the exercise does not use and stores it as null', () => {
    // a reps exercise with an out-of-range duration value, a timed exercise with an out-of-range reps value
    const reps = makeSuggestion({ durationSeconds: 99999 });
    const timed = timedSuggestion({ day: 2, reps: 99999 });
    const result = run([reps, timed], { exercises: [exercise, timedExercise] });
    expect(result).toEqual({
      kind: 'ok',
      accepted: [
        { ...reps, durationSeconds: null },
        { ...timed, reps: null },
      ],
      droppedCount: 0,
      ruleVersion: 1,
    });
  });

  it('K-8 drops a suggestion for an exercise that has no range for its own measure (bad data)', () => {
    const broken = makeExercise({ repsMin: null, repsMax: null });
    expect(run([makeSuggestion()], { exercises: [broken] })).toEqual({
      kind: 'failed',
      code: 'ERR_PLAN_NOT_CREATED',
      reason: 'none_remaining',
    });
  });

  it('K-8 drops suggestions with non-whole or negative numbers (§ 6: positive whole numbers)', () => {
    const other = makeSuggestion({ day: 2 });
    const bad = [
      makeSuggestion({ sets: 2.5 }),
      makeSuggestion({ reps: 10.5 }),
      makeSuggestion({ reps: 0 }),
      makeSuggestion({ sets: Number.NaN }),
      makeSuggestion({ sets: -1 }),
      makeSuggestion({ reps: -5 }),
    ];
    expect(run([...bad, other])).toMatchObject({ kind: 'ok', accepted: [other], droppedCount: 6 });
  });

  it('K-8 drops a suggestion outside week 1-4 or day 1-7 (K-6 slot range)', () => {
    const other = makeSuggestion({ day: 2 });
    const bad = [
      makeSuggestion({ week: 0 }),
      makeSuggestion({ week: 5 }),
      makeSuggestion({ day: 0 }),
      makeSuggestion({ day: 8 }),
    ];
    expect(run([...bad, other])).toMatchObject({ kind: 'ok', accepted: [other], droppedCount: 4 });
  });

  it('K-8 counts dropped suggestions and keeps the others in order', () => {
    const a = makeSuggestion({ day: 1 });
    const b = makeSuggestion({ day: 2, sets: 9 });
    const c = makeSuggestion({ day: 3 });
    expect(run([a, b, c])).toEqual({ kind: 'ok', accepted: [a, c], droppedCount: 1, ruleVersion: 1 });
  });

  it('K-8 fails with ERR_PLAN_NOT_CREATED when no suggestion remains', () => {
    expect(run([makeSuggestion({ sets: 99 })])).toEqual({
      kind: 'failed',
      code: 'ERR_PLAN_NOT_CREATED',
      reason: 'none_remaining',
    });
  });

  it('K-8 fails with ERR_PLAN_NOT_CREATED when the AI gave no suggestion at all', () => {
    expect(run([])).toEqual({ kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' });
  });

  describe('intensity_limit rules (stricter limits)', () => {
    it('K-8 applies a stricter intensity_limit for the exercise region', () => {
      const strict = intensityRule({ region: 'lower_back' }, { setsMax: 2, repsMin: 8 });
      const other = makeSuggestion({ day: 2, sets: 2, reps: 8 });
      const tooMany = makeSuggestion({ sets: 3 });
      const tooFew = makeSuggestion({ day: 3, reps: 7 });
      const result = run([tooMany, tooFew, other], { rules: [...rules, strict] });
      expect(result).toMatchObject({ kind: 'ok', accepted: [other], droppedCount: 2 });
    });

    it('K-8 never loosens the limits of the exercise: a looser intensity_limit changes nothing', () => {
      const loose = intensityRule({ region: 'lower_back' }, { setsMax: 10, setsMin: 0, repsMax: 600 });
      const tooMany = makeSuggestion({ sets: 4 });
      const other = makeSuggestion({ day: 2 });
      expect(run([tooMany, other], { rules: [...rules, loose] })).toMatchObject({ accepted: [other], droppedCount: 1 });
    });

    it('K-8 applies an intensity_limit for a chronic condition of the user only when the user has it', () => {
      const rule = intensityRule({ condition: 'osteoporosis' }, { repsMax: 9 });
      const long = makeSuggestion({ reps: 12 });
      const other = makeSuggestion({ day: 2, reps: 8 });
      const withCondition = run([long, other], {
        rules: [...rules, rule],
        survey: makeSurvey({ chronicConditions: ['osteoporosis'] }),
      });
      expect(withCondition).toMatchObject({ accepted: [other], droppedCount: 1 });
      const without = run([long, other], { rules: [...rules, rule] });
      expect(without).toMatchObject({ accepted: [long, other], droppedCount: 0 });
    });

    it('K-8 applies an intensity_limit for an activity level only to users of that level', () => {
      const rule = intensityRule({ activityLevel: 'low' }, { repsMax: 10 });
      const many = makeSuggestion({ reps: 12 });
      const other = makeSuggestion({ day: 2, reps: 10 });
      const low = run([many, other], { rules: [...rules, rule], survey: makeSurvey({ activityLevel: 'low' }) });
      expect(low).toMatchObject({ accepted: [other], droppedCount: 1 });
      const high = run([many, other], { rules: [...rules, rule], survey: makeSurvey({ activityLevel: 'high' }) });
      expect(high).toMatchObject({ droppedCount: 0 });
    });

    it('K-8 does not apply an intensity_limit of another region', () => {
      const rule = intensityRule({ region: 'knee' }, { setsMax: 1 });
      expect(run([makeSuggestion({ sets: 3 })], { rules: [...rules, rule] })).toMatchObject({ kind: 'ok' });
    });

    it('K-8 needs every key of the rule condition to match (region and condition together)', () => {
      const rule = intensityRule({ region: 'lower_back', condition: 'osteoporosis' }, { setsMax: 1 });
      const suggestion = makeSuggestion({ sets: 2 });
      expect(run([suggestion], { rules: [...rules, rule] })).toMatchObject({ kind: 'ok' });
      const both = run([suggestion], {
        rules: [...rules, rule],
        survey: makeSurvey({ chronicConditions: ['osteoporosis'] }),
      });
      expect(both).toEqual({ kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' });
    });

    it('K-8 applies an intensity_limit with an empty condition to everyone', () => {
      const rule = intensityRule({}, { setsMax: 1 });
      expect(run([makeSuggestion({ sets: 2 })], { rules: [...rules, rule] })).toEqual({
        kind: 'failed',
        code: 'ERR_PLAN_NOT_CREATED',
        reason: 'none_remaining',
      });
    });

    it('K-8 uses the strictest of several matching intensity_limit rules', () => {
      const a = intensityRule({}, { setsMax: 2 }, 1, 201);
      const b = intensityRule({}, { setsMax: 1 }, 1, 202);
      const result = run([makeSuggestion({ sets: 2 }), makeSuggestion({ day: 2, sets: 1 })], {
        rules: [...rules, a, b],
      });
      expect(result).toMatchObject({ droppedCount: 1 });
    });

    it('K-8 drops everything when the limits of a rule leave no allowed value (min above max)', () => {
      const rule = intensityRule({}, { setsMin: 5 });
      expect(run([makeSuggestion()], { rules: [...rules, rule] })).toEqual({
        kind: 'failed',
        code: 'ERR_PLAN_NOT_CREATED',
        reason: 'none_remaining',
      });
    });
  });

  describe('rule version and unreadable data', () => {
    it('K-8 returns the highest rule version so the plan can store it', () => {
      const result = run([makeSuggestion()], {
        rules: [redFlagRule('x', 2, 1), thresholdRule(7, 9, 5, 2), intensityRule({}, {}, 3, 3)],
      });
      expect(result).toMatchObject({ kind: 'ok', ruleVersion: 5 });
    });

    it('K-8 fails with ERR_DB_CONNECTION when the rules cannot be read (null or empty)', () => {
      const expected = { kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'rules_unreadable' };
      expect(run([makeSuggestion()], { rules: null })).toEqual(expected);
      expect(run([makeSuggestion()], { rules: [] })).toEqual(expected);
    });

    it('K-8 fails with ERR_DB_CONNECTION when an intensity_limit rule is malformed', () => {
      const broken = { id: 7, type: 'intensity_limit' as const, version: 1, condition: 'nope', constraint: {} };
      expect(run([makeSuggestion()], { rules: [...rules, broken] })).toEqual({
        kind: 'failed',
        code: 'ERR_DB_CONNECTION',
        reason: 'rules_unreadable',
      });
      const badNumber = intensityRule({}, { setsMax: 'two' });
      expect(run([makeSuggestion()], { rules: [...rules, badNumber] })).toMatchObject({
        code: 'ERR_DB_CONNECTION',
      });
      const badKey = intensityRule({ bodyPart: 'knee' }, { setsMax: 2 });
      expect(run([makeSuggestion()], { rules: [...rules, badKey] })).toMatchObject({ code: 'ERR_DB_CONNECTION' });
    });

    it('K-8 fails with ERR_DB_CONNECTION when the exercises cannot be read', () => {
      expect(run([makeSuggestion()], { exercises: null })).toEqual({
        kind: 'failed',
        code: 'ERR_DB_CONNECTION',
        reason: 'exercises_unreadable',
      });
    });

    it('K-8 does not change its inputs', () => {
      const suggestions = [makeSuggestion(), makeSuggestion({ sets: 99 })];
      const copy = structuredClone(suggestions);
      run(suggestions);
      expect(suggestions).toEqual(copy);
    });
  });
  describe('measure-specific ranges (İP-51a)', () => {
    it('K-8 an intensity_limit on reps does not create a reps range for a timed exercise', () => {
      const rule = intensityRule({}, { repsMin: 3, repsMax: 4 });
      const limits = effectiveLimits(timedExercise, makeSurvey(), [{ condition: {}, constraint: { repsMin: 3, repsMax: 4 } }]);
      expect(limits).toMatchObject({ repsMin: null, repsMax: null, durationMin: 30, durationMax: 120 });
      // and the timed suggestion is still judged on sets + duration only
      expect(run([timedSuggestion()], { exercises: [timedExercise], rules: [...rules, rule] })).toMatchObject({ kind: 'ok' });
    });

    it('K-8 an intensity_limit on duration narrows a timed exercise but never touches a reps exercise', () => {
      const rule = intensityRule({}, { durationMax: 45 });
      const long = timedSuggestion({ durationSeconds: 60 });
      const short = timedSuggestion({ day: 2, durationSeconds: 45 });
      expect(run([long, short], { exercises: [timedExercise], rules: [...rules, rule] })).toMatchObject({
        accepted: [short],
        droppedCount: 1,
      });
      expect(run([makeSuggestion()], { rules: [...rules, rule] })).toMatchObject({ kind: 'ok', droppedCount: 0 });
    });
  });

  describe('findings of the review', () => {
    it('K-8 keeps only the first suggestion per exercise, week and day and counts the rest as dropped', () => {
      const first = makeSuggestion({ week: 1, day: 1, sets: 3 });
      const again = makeSuggestion({ week: 1, day: 1, sets: 3 });
      const third = makeSuggestion({ week: 1, day: 1, sets: 1 });
      const otherDay = makeSuggestion({ week: 1, day: 2 });
      expect(run([first, again, third, otherDay])).toMatchObject({
        kind: 'ok',
        accepted: [first, otherDay],
        droppedCount: 2,
      });
    });

    it('K-8 allows the same exercise on another week, and another exercise on the same day', () => {
      const a = makeSuggestion({ week: 1, day: 1 });
      const b = makeSuggestion({ week: 2, day: 1 });
      const c = makeSuggestion({ exerciseId: 2, week: 1, day: 1 });
      const result = run([a, b, c], { exercises: [exercise, makeExercise({ id: 2 })] });
      expect(result).toMatchObject({ accepted: [a, b, c], droppedCount: 0 });
    });

    it('K-8 a dropped (invalid) suggestion does not use up its slot', () => {
      const bad = makeSuggestion({ sets: 99 });
      const good = makeSuggestion({ sets: 2 });
      expect(run([bad, good])).toMatchObject({ accepted: [good], droppedCount: 1 });
    });

    it('K-8 matches intensity_limit conditions ignoring case and spaces', () => {
      const rule = intensityRule({ region: 'Lower_Back', condition: ' Osteoporosis', activityLevel: 'MEDIUM' }, { setsMax: 1 });
      const result = run([makeSuggestion({ sets: 2 })], {
        rules: [...rules, rule],
        survey: makeSurvey({ chronicConditions: ['osteoporosis '] }),
      });
      expect(result).toEqual({ kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' });
    });

    it('K-8 fails with ERR_DB_CONNECTION when the same exercise id appears twice in the library', () => {
      const result = run([makeSuggestion()], { exercises: [exercise, makeExercise({ id: 1, version: 2 })] });
      expect(result).toEqual({ kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'exercises_unreadable' });
    });

    it('K-8 an unapproved new version (approved = false) never enters the plan', () => {
      const result = run([makeSuggestion()], { exercises: [makeExercise({ id: 1, version: 2, approved: false })] });
      expect(result).toEqual({ kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' });
    });
  });

  describe('rule versions', () => {
    it.each([
      ['NaN', Number.NaN],
      ['0', 0],
      ['fractional', 2.5],
      ['Infinity', Number.POSITIVE_INFINITY],
    ])('K-8 fails with ERR_DB_CONNECTION when a rule has version %s', (_name, version) => {
      const result = run([makeSuggestion()], { rules: [...rules, redFlagRule('x', version, 9)] });
      expect(result).toEqual({ kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'rules_unreadable' });
    });
  });

  describe('Turkish letters', () => {
    it('K-8 matches an intensity_limit condition with İ, I and i spelled differently', () => {
      const rule = intensityRule({ condition: 'İLERİ OSTEOPOROZ' }, { setsMax: 1 });
      const result = run([makeSuggestion({ sets: 2 })], {
        rules: [...rules, rule],
        survey: makeSurvey({ chronicConditions: ['ileri osteoporoz'] }),
      });
      expect(result).toEqual({ kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' });
    });
  });

  describe('dotless ı', () => {
    it('K-8 matches an intensity_limit condition KALÇA ÇIKIĞI with kalça çıkığı', () => {
      const rule = intensityRule({ condition: 'KALÇA ÇIKIĞI' }, { setsMax: 1 });
      const result = run([makeSuggestion({ sets: 2 })], {
        rules: [...rules, rule],
        survey: makeSurvey({ chronicConditions: ['kalça çıkığı'] }),
      });
      expect(result).toEqual({ kind: 'failed', code: 'ERR_PLAN_NOT_CREATED', reason: 'none_remaining' });
    });
  });

  describe('malformed survey lists', () => {
    it.each([
      ['chronicConditions undefined', { chronicConditions: undefined }],
      ['painRegions undefined', { painRegions: undefined }],
      ['chronicConditions with a number', { chronicConditions: [5] }],
    ])('K-8 fails with ERR_INVALID_INPUT and does not throw (%s)', (_name, broken) => {
      const survey = { ...makeSurvey(), ...broken } as never;
      expect(run([makeSuggestion()], { survey })).toEqual({
        kind: 'failed',
        code: 'ERR_INVALID_INPUT',
        reason: 'survey_invalid',
      });
    });
  });
});
