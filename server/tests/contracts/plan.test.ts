import { describe, expect, it } from 'vitest';
import {
  approvePlanParams,
  approvePlanResponse,
  createPlanBody,
  createPlanResponse,
  examples,
  getPendingPlanResponse,
  rejectPlanResponse,
} from '../../src/plan/contract.js';

// docs/api/plan.md: every example parses with its response schema; invalid input is rejected.

describe('plan contract', () => {
  it('parses every example with its response schema', () => {
    expect(createPlanResponse.safeParse(examples.createPlanCreated).success).toBe(true);
    expect(createPlanResponse.safeParse(examples.createPlanRisky).success).toBe(true);
    expect(getPendingPlanResponse.safeParse(examples.getPendingPlan).success).toBe(true);
    expect(getPendingPlanResponse.safeParse(examples.getPendingPlanNone).success).toBe(true);
    expect(approvePlanResponse.safeParse(examples.approvePlan).success).toBe(true);
    expect(rejectPlanResponse.safeParse(examples.rejectPlan).success).toBe(true);
  });

  it('keeps a pending plan without start and end date and a plan of four weeks of seven days', () => {
    const plan = createPlanResponse.parse(examples.createPlanCreated);
    if (plan.outcome !== 'created') throw new Error('expected created');
    expect(plan.plan.startDate).toBeNull();
    expect(plan.plan.weeks).toHaveLength(4);
    expect(plan.plan.weeks.every((week) => week.days.length === 7)).toBe(true);
  });

  it('rejects a risky answer without reasons and an unknown outcome', () => {
    expect(createPlanResponse.safeParse({ outcome: 'risky', reasons: [] }).success).toBe(false);
    expect(createPlanResponse.safeParse({ outcome: 'maybe' }).success).toBe(false);
  });

  it('rejects a plan id that is not a positive whole number', () => {
    expect(approvePlanParams.safeParse({ planId: '7' }).success).toBe(true);
    expect(approvePlanParams.safeParse({ planId: '0' }).success).toBe(false);
    expect(approvePlanParams.safeParse({ planId: 'abc' }).success).toBe(false);
    expect(approvePlanParams.safeParse({}).success).toBe(false);
  });

  it('drops every key of the request body (K-2: nothing is read from it)', () => {
    expect(createPlanBody.parse({ role: 'admin', status: 'active', userId: 9, surveyId: 3 })).toEqual({});
  });
});
