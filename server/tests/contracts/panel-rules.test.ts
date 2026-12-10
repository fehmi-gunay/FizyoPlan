import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  approveRuleBody,
  createRuleBody,
  detailQuery,
  examples,
  listQuery,
  listResponse,
  ruleResponse,
  updateRuleBody,
  versionConflictResponse,
} from '../../src/panel-rules/contract.js';

// docs/api/panel-rules.md is the contract the page builds against: every example is valid and is in the doc.

function docJsonBlocks(): unknown[] {
  const text = readFileSync(new URL('../../../docs/api/panel-rules.md', import.meta.url), 'utf8');
  return [...text.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map((match) => JSON.parse(match[1] ?? 'null') as unknown);
}

describe('panel-rules contract', () => {
  it('parses every response example', () => {
    expect(listResponse.parse(examples.list)).toEqual(examples.list);
    for (const rule of [examples.thresholdPending, examples.redFlagApproved, examples.intensityDraft]) {
      expect(ruleResponse.parse(rule)).toEqual(rule);
    }
    expect(versionConflictResponse.parse(examples.versionConflict)).toEqual(examples.versionConflict);
  });

  it('ties `values` to the rule type', () => {
    const wrong = { ...examples.thresholdPending, values: examples.redFlagApproved.values };
    expect(ruleResponse.safeParse(wrong).success).toBe(false);
    const wrongInForce = {
      ...examples.thresholdPending,
      inForce: { ...examples.thresholdPending.inForce, values: examples.intensityDraft.values },
    };
    expect(ruleResponse.safeParse(wrongInForce).success).toBe(false);
  });

  it('parses every request example', () => {
    expect(listQuery.parse(examples.listQuery).approval).toBe('pending');
    expect(createRuleBody.safeParse(examples.createBody).success).toBe(true);
    expect(updateRuleBody.safeParse(examples.updateThresholdBody).success).toBe(true);
    expect(approveRuleBody.safeParse(examples.approveBody).success).toBe(true);
  });

  it('has every example in the doc as the same JSON', () => {
    const blocks = docJsonBlocks();
    for (const [name, example] of Object.entries(examples)) {
      expect(blocks, `example ${name} missing in the doc`).toContainEqual(example);
    }
  });

  it('rejects bad descriptions and thresholds (KAPSAM § 6)', () => {
    const threshold = examples.updateThresholdBody;
    const bad = (patch: Record<string, unknown>) => updateRuleBody.safeParse({ ...threshold, ...patch }).success;
    expect(bad({ description: '' })).toBe(false);
    expect(bad({ description: 'x'.repeat(501) })).toBe(false);
    expect(bad({ description: 'x'.repeat(500) })).toBe(true);
    expect(bad({ painThreshold: -1 })).toBe(false);
    expect(bad({ painThreshold: 11 })).toBe(false);
    expect(bad({ difficultyThreshold: 7.5 })).toBe(false);
    expect(bad({ difficultyThreshold: 0 })).toBe(true);
    expect(bad({ baseVersion: 0 })).toBe(false);
  });

  it('needs at least one positive intensity limit', () => {
    const bad = (patch: Record<string, unknown>) => createRuleBody.safeParse({ ...examples.createBody, ...patch }).success;
    expect(bad({ limits: {} })).toBe(false);
    expect(bad({ limits: { maxSets: 0 } })).toBe(false);
    expect(bad({ limits: { maxReps: 2.5 } })).toBe(false);
    expect(bad({ limits: { maxSets: 2 } })).toBe(true);
    const result = createRuleBody.safeParse({ ...examples.createBody, limits: {} });
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toContain('limits');
  });

  it('checks appliesTo against its kind', () => {
    const bad = (appliesTo: unknown) => createRuleBody.safeParse({ ...examples.createBody, appliesTo }).success;
    expect(bad({ kind: 'region', key: 'hip' })).toBe(false);
    expect(bad({ kind: 'activity_level', key: 'knee' })).toBe(false);
    expect(bad({ kind: 'activity_level', key: 'high' })).toBe(true);
    expect(bad({ kind: 'chronic_condition', key: 'osteoporosis' })).toBe(true);
    expect(bad({ kind: 'other', key: 'x' })).toBe(false);
  });

  it('creates only an intensity limit and keeps the type fixed on edit (K-18)', () => {
    expect(createRuleBody.safeParse({ ...examples.createBody, type: 'threshold' }).success).toBe(false);
    expect(updateRuleBody.safeParse({ ...examples.updateThresholdBody, type: 'other' }).success).toBe(false);
    const { baseVersion, ...withoutBase } = examples.updateThresholdBody;
    expect(baseVersion).toBe(1);
    expect(updateRuleBody.safeParse(withoutBase).success).toBe(false);
  });

  it('never reads role, approved or version from a body (K-2)', () => {
    const parsed = createRuleBody.parse({ ...examples.createBody, approved: true, version: 5, role: 'admin', ruleKey: 'x' });
    for (const key of ['approved', 'version', 'role', 'ruleKey']) expect(parsed).not.toHaveProperty(key);
  });

  it('limits the queries', () => {
    expect(listQuery.safeParse({ approval: 'maybe' }).success).toBe(false);
    expect(listQuery.safeParse({ q: 'x'.repeat(101) }).success).toBe(false);
    expect(detailQuery.safeParse({ version: '0' }).success).toBe(false);
  });
});
