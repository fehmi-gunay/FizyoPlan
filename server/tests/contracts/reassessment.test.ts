import { describe, expect, it } from 'vitest';
import {
  examples,
  getMyPlanResponse,
  getPastPlanParams,
  getPastPlanResponse,
  getReassessmentStatusResponse,
  startReassessmentBody,
  startReassessmentResponse,
} from '../../src/reassessment/contract.js';

// docs/api/reassessment.md (PL-5 My plan and PL-6): examples parse; the start request reads nothing from its body.

describe('reassessment contract', () => {
  it('parses every example with its response schema', () => {
    expect(getMyPlanResponse.safeParse(examples.getMyPlan).success).toBe(true);
    expect(getMyPlanResponse.safeParse(examples.getMyPlanNoPlan).success).toBe(true);
    expect(getMyPlanResponse.safeParse(examples.getMyPlanNoSurvey).success).toBe(true);
    expect(getPastPlanResponse.safeParse(examples.getPastPlan).success).toBe(true);
    expect(getReassessmentStatusResponse.safeParse(examples.getReassessmentStatus).success).toBe(true);
    expect(getReassessmentStatusResponse.safeParse(examples.getReassessmentStatusNoPlan).success).toBe(true);
    expect(startReassessmentResponse.safeParse(examples.startReassessmentResumed).success).toBe(true);
    expect(startReassessmentResponse.safeParse(examples.startReassessmentRisky).success).toBe(true);
  });

  it('needs one summary for each of the four weeks', () => {
    const plan = examples.getMyPlan.plan;
    const three = { ...examples.getMyPlan, plan: { ...plan, weekSummaries: plan.weekSummaries.slice(0, 3) } };
    expect(getMyPlanResponse.safeParse(three).success).toBe(false);
  });

  it('lists only finished plans in the past plans', () => {
    const open = { ...examples.getMyPlan, pastPlans: [{ ...examples.getMyPlan.pastPlans[0], status: 'active' }] };
    expect(getMyPlanResponse.safeParse(open).success).toBe(false);
  });

  it('rejects an unknown outcome', () => {
    expect(startReassessmentResponse.safeParse({ ...examples.startReassessmentResumed, outcome: 'paused' }).success).toBe(false);
  });

  it('needs the dose mode of every change (reps or timed)', () => {
    const [change] = examples.startReassessmentResumed.changes;
    const without = { ...examples.startReassessmentResumed, changes: [{ ...change, mode: undefined }] };
    const timed = { ...examples.startReassessmentResumed, changes: [{ ...change, mode: 'timed' }] };
    expect(startReassessmentResponse.safeParse(without).success).toBe(false);
    expect(startReassessmentResponse.safeParse(timed).success).toBe(true);
  });

  it('reads nothing from the start body (K-2)', () => {
    expect(startReassessmentBody.parse({ planId: 7, status: 'active', userId: 3 })).toEqual({});
  });

  it('rejects a bad plan id', () => {
    expect(getPastPlanParams.safeParse({ planId: '5' }).success).toBe(true);
    expect(getPastPlanParams.safeParse({ planId: '-1' }).success).toBe(false);
  });

  it('accepts only a finished plan as a past plan', () => {
    const active = { plan: { ...examples.getPastPlan.plan, status: 'active' } };
    expect(getPastPlanResponse.safeParse(active).success).toBe(false);
  });
});
