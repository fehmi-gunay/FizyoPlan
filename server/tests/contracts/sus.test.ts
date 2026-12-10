import { describe, expect, it } from 'vitest';
import {
  examples,
  getSusStatusResponse,
  snoozeSusBody,
  snoozeSusResponse,
  submitSusBody,
  submitSusResponse,
} from '../../src/sus/contract.js';

// docs/api/sus.md, K-21: ten answers 1-5; no score in any answer (the user never sees it).

describe('sus contract', () => {
  it('parses every example with its schema', () => {
    for (const key of ['getSusStatusOffered', 'getSusStatusSnoozed', 'getSusStatusAnswered', 'getSusStatusNotOffered'] as const) {
      expect(getSusStatusResponse.safeParse(examples[key]).success).toBe(true);
    }
    expect(submitSusBody.safeParse(examples.submitSusBody).success).toBe(true);
    expect(submitSusResponse.safeParse(examples.submitSus).success).toBe(true);
    expect(snoozeSusResponse.safeParse(examples.snoozeSus).success).toBe(true);
  });

  it('needs exactly ten answers between 1 and 5', () => {
    expect(submitSusBody.safeParse({ answers: [] }).success).toBe(false);
    expect(submitSusBody.safeParse({ answers: [1, 2, 3, 4, 5, 1, 2, 3, 4] }).success).toBe(false);
    expect(submitSusBody.safeParse({ answers: [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1] }).success).toBe(false);
    expect(submitSusBody.safeParse({ answers: [0, 2, 3, 4, 5, 1, 2, 3, 4, 5] }).success).toBe(false);
    expect(submitSusBody.safeParse({ answers: [6, 2, 3, 4, 5, 1, 2, 3, 4, 5] }).success).toBe(false);
    expect(submitSusBody.safeParse({ answers: [1.5, 2, 3, 4, 5, 1, 2, 3, 4, 5] }).success).toBe(false);
    expect(submitSusBody.safeParse({}).success).toBe(false);
  });

  it('drops a score or user id sent by the client (K-2, K-21)', () => {
    const parsed = submitSusBody.parse({ ...examples.submitSusBody, score: 100, userId: 3 });
    expect(Object.keys(parsed)).toEqual(['answers']);
  });

  it('carries no score in any answer (K-21)', () => {
    const answers = [examples.getSusStatusOffered, examples.getSusStatusAnswered, examples.submitSus, examples.snoozeSus];
    for (const answer of answers) expect(JSON.stringify(answer)).not.toMatch(/score|puan/i);
    expect(Object.keys(submitSusResponse.shape)).toEqual(['answeredAt']);
  });

  it('reads nothing from the snooze body', () => {
    expect(snoozeSusBody.parse({ status: 'answered' })).toEqual({});
  });
});
