import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { examples, statisticsResponse } from '../../src/statistics/contract.js';

// docs/api/statistics.md is the contract the page builds against: every example is valid and is in the doc.

function docJsonBlocks(): unknown[] {
  const text = readFileSync(new URL('../../../docs/api/statistics.md', import.meta.url), 'utf8');
  return [...text.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map((match) => JSON.parse(match[1] ?? 'null') as unknown);
}

describe('statistics contract', () => {
  it('parses every response example', () => {
    expect(statisticsResponse.parse(examples.statistics)).toEqual(examples.statistics);
    expect(statisticsResponse.parse(examples.empty)).toEqual(examples.empty);
  });

  it('has every example in the doc as the same JSON', () => {
    const blocks = docJsonBlocks();
    for (const [name, example] of Object.entries(examples)) {
      expect(blocks, `example ${name} missing in the doc`).toContainEqual(example);
    }
  });

  it('keeps the example consistent with K-20 and K-21', () => {
    const { success, sus, plans } = examples.statistics;
    expect(sus.distribution.reduce((sum, bin) => sum + bin.count, 0)).toBe(sus.n);
    expect(Object.values(plans.byStatus).reduce((sum, value) => sum + value, 0)).toBe(plans.total);
    expect(success.u.percent).toBe(Math.round((success.u.suitablePlans / success.u.reviewedPlans) * 1000) / 10);
    expect(success.d.percent).toBe(Math.round((success.d.doneItems / success.d.plannedItems) * 1000) / 10);
    const t = (sus.stats.mean - 68) / (sus.stats.sd / Math.sqrt(sus.n));
    expect(t).toBeCloseTo(sus.stats.t, 2);
    expect(sus.stats.df).toBe(sus.n - 1);
  });

  it('rejects answers outside the contract', () => {
    const bad = (patch: Record<string, unknown>) => statisticsResponse.safeParse({ ...examples.statistics, ...patch }).success;
    expect(bad({ plans: { total: 1, byStatus: { active: 1 } } })).toBe(false);
    expect(bad({ sus: { ...examples.statistics.sus, benchmark: 70 } })).toBe(false);
    expect(bad({ sus: { ...examples.statistics.sus, scores: [80, 90] } })).toBe(false);
    expect(bad({ sus: { ...examples.statistics.sus, distribution: examples.statistics.sus.distribution.slice(1) } })).toBe(false);
    expect(bad({ success: { ...examples.statistics.success, u: { reviewedPlans: 1, suitablePlans: 1, percent: 101 } } })).toBe(false);
  });

  it('carries no person data (K-19, K-21)', () => {
    const text = JSON.stringify(examples);
    for (const key of ['"email"', '"firstName"', '"lastName"', '"birthDate"', '"userId"', '"scores"', '"answers"']) {
      expect(text).not.toContain(key);
    }
  });
});
