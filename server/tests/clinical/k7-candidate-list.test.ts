import { describe, expect, it } from 'vitest';
import { buildCandidateList } from '../../src/domain/clinical/k7-candidate-list.js';
import { makeExercise, makeSurvey } from './fixtures.js';

describe('K-7 candidate list', () => {
  it('K-7 includes an approved exercise whose region is one of the pain regions', () => {
    const exercise = makeExercise({ id: 1, region: 'lower_back' });
    expect(buildCandidateList([exercise], makeSurvey({ painRegions: ['lower_back'] }))).toEqual([exercise]);
  });

  it('K-7 excludes an exercise that is not approved', () => {
    const exercise = makeExercise({ approved: false });
    expect(buildCandidateList([exercise], makeSurvey())).toEqual([]);
  });

  it('K-7 excludes an exercise whose region is not a pain region', () => {
    const exercise = makeExercise({ region: 'knee' });
    expect(buildCandidateList([exercise], makeSurvey({ painRegions: ['lower_back', 'neck'] }))).toEqual([]);
  });

  it('K-7 keeps exercises of every selected pain region', () => {
    const back = makeExercise({ id: 1, region: 'lower_back' });
    const neck = makeExercise({ id: 2, region: 'neck' });
    const knee = makeExercise({ id: 3, region: 'knee' });
    const survey = makeSurvey({ painRegions: ['lower_back', 'neck'] });
    expect(buildCandidateList([back, neck, knee], survey).map((e) => e.id)).toEqual([1, 2]);
  });

  it('K-7 excludes an exercise whose contraindications overlap the chronic conditions', () => {
    const exercise = makeExercise({ contraindications: ['osteoporosis', 'disc_herniation'] });
    expect(buildCandidateList([exercise], makeSurvey({ chronicConditions: ['osteoporosis'] }))).toEqual([]);
  });

  it.each([
    ['upper case contraindication', 'Osteoporosis', 'osteoporosis'],
    ['upper case condition', 'osteoporosis', 'OSTEOPOROSIS'],
    ['trailing space', 'osteoporosis ', 'osteoporosis'],
    ['leading space in the condition', 'osteoporosis', ' osteoporosis'],
  ])('K-7 matches contraindications ignoring case and spaces (%s)', (_name, contraindication, condition) => {
    const exercise = makeExercise({ contraindications: [contraindication] });
    expect(buildCandidateList([exercise], makeSurvey({ chronicConditions: [condition] }))).toEqual([]);
  });

  it('K-7 keeps an exercise whose contraindications do not overlap the chronic conditions', () => {
    const exercise = makeExercise({ contraindications: ['osteoporosis'] });
    expect(buildCandidateList([exercise], makeSurvey({ chronicConditions: ['rheumatoid_arthritis'] }))).toEqual([
      exercise,
    ]);
  });

  it('K-7 keeps an exercise with contraindications when the user has no chronic condition', () => {
    const exercise = makeExercise({ contraindications: ['osteoporosis'] });
    expect(buildCandidateList([exercise], makeSurvey({ chronicConditions: [] }))).toEqual([exercise]);
  });

  it('K-7 excludes a locked exercise (approval removed, K-17) from a new plan', () => {
    // K-17: an exercise that lost approval never enters a new plan; the data package maps it to approved = false.
    const locked = makeExercise({ id: 5, approved: false });
    const fine = makeExercise({ id: 6 });
    expect(buildCandidateList([locked, fine], makeSurvey()).map((e) => e.id)).toEqual([6]);
  });

  it('K-7 gives an empty list when the library is empty', () => {
    expect(buildCandidateList([], makeSurvey())).toEqual([]);
  });

  it('K-7 does not change the input list', () => {
    const exercises = [makeExercise({ id: 1 }), makeExercise({ id: 2, approved: false })];
    const copy = structuredClone(exercises);
    buildCandidateList(exercises, makeSurvey());
    expect(exercises).toEqual(copy);
  });

  it.each([
    ['İLERİ OSTEOPOROZ', 'ileri osteoporoz'],
    ['ileri osteoporoz', 'İLERİ OSTEOPOROZ'],
    ['ILERI OSTEOPOROZ', 'ileri osteoporoz'],
    ['i̇leri osteoporoz', 'İleri osteoporoz'],
    ['kırık', 'KırıK'.toLowerCase()],
  ])('K-7 matches Turkish spellings (İ, I, i, ı) of a contraindication: %s vs %s', (contraindication, condition) => {
    const exercise = makeExercise({ contraindications: [contraindication] });
    expect(buildCandidateList([exercise], makeSurvey({ chronicConditions: [condition] }))).toEqual([]);
  });

  // Lead, 2026-12-07: dotless ı and i are one key (always towards matching, the safe side).
  it('K-7 treats dotless ı and dotted i as the same letter (KALÇA ÇIKIĞI vs kalça çıkığı)', () => {
    const exercise = makeExercise({ contraindications: ['KALÇA ÇIKIĞI'] });
    expect(buildCandidateList([exercise], makeSurvey({ chronicConditions: ['kalça çıkığı'] }))).toEqual([]);
    expect(buildCandidateList([exercise], makeSurvey({ chronicConditions: ['kalça çikiği'] }))).toEqual([]);
  });

  it('K-7 ışık, işik and IŞIK are one key', () => {
    const exercise = makeExercise({ contraindications: ['IŞIK'] });
    for (const condition of ['ışık', 'işik']) {
      expect(buildCandidateList([exercise], makeSurvey({ chronicConditions: [condition] }))).toEqual([]);
    }
  });

  it.each([
    ['chronicConditions undefined', { chronicConditions: undefined }],
    ['chronicConditions with a number', { chronicConditions: [5] }],
    ['painRegions undefined', { painRegions: undefined }],
    ['painRegions with null', { painRegions: [null] }],
  ])('K-7 gives no candidates (and does not throw) when the survey lists are malformed (%s)', (_name, broken) => {
    const survey = { ...makeSurvey(), ...broken } as never;
    expect(buildCandidateList([makeExercise()], survey)).toEqual([]);
  });

  it('K-7 excludes an exercise whose contraindications are not a list of strings', () => {
    const bad = makeExercise({ contraindications: undefined as never });
    const bad2 = makeExercise({ id: 2, contraindications: [1] as never });
    expect(buildCandidateList([bad, bad2], makeSurvey())).toEqual([]);
  });
});
