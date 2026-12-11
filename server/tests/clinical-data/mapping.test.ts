import { describe, expect, it } from 'vitest';
import { toClinicalExercise, toClinicalRule, toListEntry } from '../../src/clinical-data/mapping.js';
import { readThresholds } from '../../src/domain/clinical/rule-data.js';

// KAPSAM § 4.1: database rows map to the clinical core types (İP-08 types.ts).

const versionRow = {
  id: 90,
  exerciseId: 7,
  version: 3,
  name: 'Köprü kurma',
  description: 'Kısa açıklama',
  steps: '1. Sırtüstü yatın.',
  videoUrl: 'https://example.com/video',
  region: 'lower_back' as const,
  difficulty: 'medium' as const,
  contraindications: ['lumbar_disc_herniation'],
  setsMin: 2,
  setsMax: 3,
  repsMin: 8,
  repsMax: 15,
  durationMin: 10,
  durationMax: 30,
  measure: 'reps' as const,
  approved: true,
  approvedBy: 1,
  approvedAt: new Date('2027-01-01T00:00:00Z'),
  createdBy: 1,
  createdAt: new Date('2027-01-01T00:00:00Z'),
};

describe('toClinicalExercise', () => {
  it('uses the stable exercise id (not the version row id), the version, the approved flag and the limits', () => {
    expect(toClinicalExercise(versionRow)).toEqual({
      id: 7,
      version: 3,
      measure: 'reps',
      approved: true,
      region: 'lower_back',
      contraindications: ['lumbar_disc_herniation'],
      setsMin: 2,
      setsMax: 3,
      repsMin: 8,
      repsMax: 15,
      durationMin: 10,
      durationMax: 30,
    });
  });

  it('keeps an unapproved version unapproved', () => {
    expect(toClinicalExercise({ ...versionRow, approved: false }).approved).toBe(false);
  });
});

describe('toClinicalRule', () => {
  it('maps type, version, condition and constraint; a threshold rule is readable by the clinical core', () => {
    const rule = toClinicalRule({
      id: 4,
      ruleKey: 'threshold.default',
      type: 'threshold',
      description: 'Eşik',
      condition: {},
      constraint: { painThreshold: 7, difficultyThreshold: 9 },
      approvedBy: null,
      approvedAt: null,
      createdBy: null,
      version: 1,
      status: 'draft',
      createdAt: new Date(),
    });

    expect(rule).toEqual({
      id: 4,
      type: 'threshold',
      version: 1,
      condition: {},
      constraint: { painThreshold: 7, difficultyThreshold: 9 },
    });
    expect(readThresholds([rule])).toEqual({ painThreshold: 7, difficultyThreshold: 9 });
  });
});

describe('toListEntry', () => {
  it('returns key, label and status only', () => {
    expect(
      toListEntry({
        id: 1,
        kind: 'red_flag',
        itemKey: 'groin_numbness',
        label: 'Kasık bölgesinde uyuşma',
        sortOrder: 1,
        status: 'draft',
        createdAt: new Date(),
      }),
    ).toEqual({ key: 'groin_numbness', label: 'Kasık bölgesinde uyuşma', status: 'draft' });
  });
});
