import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  decisionBody,
  decisionsResponse,
  examples,
  listQuery,
  listResponse,
  planIdParams,
  planResponse,
} from '../../src/panel-review/contract.js';

// docs/api/panel-review.md is the contract the page builds against: every example is valid and is in the doc.

function docJsonBlocks(): unknown[] {
  const text = readFileSync(new URL('../../../docs/api/panel-review.md', import.meta.url), 'utf8');
  return [...text.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map((match) => JSON.parse(match[1] ?? 'null') as unknown);
}

describe('panel-review contract', () => {
  it('parses every response example', () => {
    expect(listResponse.parse(examples.list)).toEqual(examples.list);
    expect(planResponse.parse(examples.plan)).toEqual(examples.plan);
    expect(decisionsResponse.parse(examples.decisions)).toEqual(examples.decisions);
    expect(planResponse.shape.suspension.unwrap().parse(examples.suspension)).toEqual(examples.suspension);
  });

  it('parses every request example', () => {
    expect(listQuery.safeParse(examples.listQuery).success).toBe(true);
    expect(decisionBody.safeParse(examples.decisionBody).success).toBe(true);
  });

  it('has every example in the doc as the same JSON', () => {
    const blocks = docJsonBlocks();
    for (const [name, example] of Object.entries(examples)) {
      expect(blocks, `example ${name} missing in the doc`).toContainEqual(example);
    }
  });

  it('rejects a decision outside the doc limits (KAPSAM § 6, K-19)', () => {
    expect(decisionBody.safeParse({}).success).toBe(false);
    expect(decisionBody.safeParse({ decision: 'maybe' }).success).toBe(false);
    expect(decisionBody.safeParse({ decision: 'suitable', note: 'x'.repeat(501) }).success).toBe(false);
    expect(decisionBody.safeParse({ decision: 'not_suitable', note: 'x'.repeat(500) }).success).toBe(true);
    expect(decisionBody.safeParse({ decision: 'suitable' }).success).toBe(true);
  });

  it('never reads the expert, the plan or a date from the decision body (K-2)', () => {
    const parsed = decisionBody.parse({ decision: 'suitable', userId: 3, expertId: 9, planId: 1, decidedAt: 'x', role: 'admin' });
    expect(Object.keys(parsed)).toEqual(['decision']);
  });

  it('limits the list query and defaults to all plans, newest first', () => {
    const defaults = listQuery.parse({});
    expect(defaults).toMatchObject({ review: 'all', sort: 'createdAt', order: 'desc', page: 1, pageSize: 20 });
    expect(listQuery.safeParse({ status: 'deleted' }).success).toBe(false);
    expect(listQuery.safeParse({ review: 'later' }).success).toBe(false);
    expect(listQuery.safeParse({ q: 'K-00000000042' }).success).toBe(false);
    expect(listQuery.safeParse({ pageSize: '0' }).success).toBe(false);
    expect(planIdParams.safeParse({ planId: 'abc' }).success).toBe(false);
  });

  it('accepts only real calendar days', () => {
    expect(planResponse.safeParse({ ...examples.plan, startDate: '2027-02-31' }).success).toBe(false);
    expect(planResponse.safeParse({ ...examples.plan, endDate: '2027-04-31' }).success).toBe(false);
    expect(planResponse.safeParse({ ...examples.plan, startDate: '2028-02-29' }).success).toBe(true);
  });

  it('carries no name, email or birth date of a user (K-19)', () => {
    const text = JSON.stringify([examples.list, examples.plan, examples.decisions]);
    for (const key of ['"email"', '"firstName"', '"lastName"', '"birthDate"', '"userId"', '"title"']) {
      expect(text).not.toContain(key);
    }
    expect(() => planResponse.parse({ ...examples.plan, email: 'a@b.com' })).toThrow();
    expect(() => listResponse.parse({ ...examples.list, items: [{ ...examples.list.items[0], firstName: 'Ayşe' }] })).toThrow();
  });
});
