import { describe, expect, it } from 'vitest';
import { reassess, type ReassessmentInput } from '../../src/domain/clinical/k14-reassessment.js';
import type { PlanStatus } from '../../src/domain/clinical/types.js';
import {
  intensityRule,
  makeExercise,
  makePlanExercise,
  makeSurvey,
  redFlagRule,
  thresholdRule,
} from './fixtures.js';

// Exercise 1 and 2 are reps exercises with minimum 1 set / 5 reps (no duration range); `timed` is a timed one: 1 set / 30 s. Thresholds θa = 7, θz = 9 (fixture values).
const rules = [redFlagRule('groin_numbness'), thresholdRule(7, 9)];
const timed = makeExercise({ id: 3, measure: 'duration', repsMin: null, repsMax: null, durationMin: 30, durationMax: 120 });
const exercises = [makeExercise({ id: 1 }), makeExercise({ id: 2 }), timed];

// Unless a test passes `suspendingFeedback`, the first feedback of `latestFeedback` that reaches the fixture
// thresholds (θa 7, θz 9) is the one that suspended the plan.
function run(overrides: Partial<ReassessmentInput> = {}) {
  const latestFeedback = overrides.latestFeedback ?? [];
  const suspendingFeedback =
    overrides.suspendingFeedback !== undefined
      ? overrides.suspendingFeedback
      : (latestFeedback.find((f) => f.pain >= 7 || f.difficulty >= 9) ?? null);
  return reassess({
    planStatus: 'under_review',
    survey: makeSurvey(),
    rules,
    exercises,
    planExercises: [makePlanExercise({ id: 10, exerciseId: 1, day: 3, done: false })],
    ...overrides,
    latestFeedback,
    suspendingFeedback,
  });
}

describe('K-14 reassessment adjustment', () => {
  describe('state and risk', () => {
    it('K-14 runs only on an under_review plan (suspended -> under_review is set by the caller): any other state is ERR_INVALID_STATE', () => {
      const others: PlanStatus[] = ['pending_approval', 'active', 'suspended', 'completed', 'terminated'];
      for (const planStatus of others) {
        expect(run({ planStatus })).toEqual({ kind: 'invalid_state', code: 'ERR_INVALID_STATE' });
      }
    });

    it('K-14 terminates with the referral when the new survey is risky', () => {
      const result = run({ survey: makeSurvey({ redFlags: ['groin_numbness'] }) });
      expect(result).toEqual({
        kind: 'terminated',
        reason: 'risky',
        risk: { kind: 'risky', reasons: [{ type: 'red_flag', symptom: 'groin_numbness' }] },
      });
    });

    it('K-14 terminates when the new survey says recent surgery', () => {
      expect(run({ survey: makeSurvey({ recentSurgery: true }) })).toMatchObject({ kind: 'terminated', reason: 'risky' });
    });

    it('K-14 terminates when the new survey is unassessable (invalid survey)', () => {
      expect(run({ survey: makeSurvey({ age: 12 }) })).toEqual({
        kind: 'terminated',
        reason: 'unassessable',
        risk: { kind: 'unassessable', reason: 'survey_invalid' },
      });
    });

    // Fehmi, 2026-12-07 (a): unreadable K-4 rules fail the reassessment (plan stays suspended), they do not terminate.
    it('K-14 fails with ERR_RULE_NOT_FOUND when the risk rules cannot be read (plan stays suspended)', () => {
      expect(run({ rules: [thresholdRule()] })).toEqual({
        kind: 'failed',
        code: 'ERR_RULE_NOT_FOUND',
        reason: 'risk_rules_not_found',
      });
    });

    it('K-14 fails (not terminated) when a selected red flag is in no red_flag rule', () => {
      expect(run({ survey: makeSurvey({ redFlags: ['unlisted_symptom'] }) })).toEqual({
        kind: 'failed',
        code: 'ERR_RULE_NOT_FOUND',
        reason: 'risk_rules_not_found',
      });
    });

    it('K-14 terminates as risky on recent surgery even when the risk rules cannot be read', () => {
      expect(run({ rules: [thresholdRule()], survey: makeSurvey({ recentSurgery: true }) })).toMatchObject({
        kind: 'terminated',
        reason: 'risky',
      });
    });

    it('K-14 terminates when the survey is missing', () => {
      expect(run({ survey: null })).toEqual({
        kind: 'terminated',
        reason: 'unassessable',
        risk: { kind: 'unassessable', reason: 'survey_missing' },
      });
    });
  });

  describe('eligible: reduce or remove', () => {
    const items = [
      makePlanExercise({ id: 10, exerciseId: 1, day: 1, done: true, sets: 3, reps: 12, durationSeconds: null }),
      makePlanExercise({ id: 11, exerciseId: 1, day: 2, done: false, sets: 3, reps: 12, durationSeconds: null }),
      makePlanExercise({ id: 12, exerciseId: 1, day: 3, done: false, sets: 2, reps: 10, durationSeconds: null }),
      makePlanExercise({ id: 20, exerciseId: 2, day: 2, done: false, sets: 3, reps: 12, durationSeconds: null }),
    ];

    it('K-14 reduces the remaining days of an exercise whose pain crossed θa to the minimum allowed', () => {
      const result = run({
        planExercises: items,
        latestFeedback: [{ planExerciseId: 10, pain: 7, difficulty: 0 }],
      });
      expect(result).toEqual({
        kind: 'active',
        updated: [
          { ...items[1], sets: 1, reps: 5, durationSeconds: null },
          { ...items[2], sets: 1, reps: 5, durationSeconds: null },
        ],
        removedIds: [],
      });
    });

    it('K-14 also reduces when difficulty crossed θz', () => {
      const result = run({
        planExercises: items,
        latestFeedback: [{ planExerciseId: 20, pain: 0, difficulty: 9 }],
      });
      expect(result).toEqual({
        kind: 'active',
        updated: [{ ...items[3], sets: 1, reps: 5, durationSeconds: null }],
        removedIds: [],
      });
    });

    it('K-14 leaves other exercises alone when their feedback stayed below both thresholds', () => {
      const result = run({
        planExercises: items,
        suspendingFeedback: { planExerciseId: 20, pain: 9, difficulty: 0 },
        latestFeedback: [{ planExerciseId: 10, pain: 6, difficulty: 8 }],
      });
      expect(result).toEqual({
        kind: 'active',
        updated: [{ ...items[3], sets: 1, reps: 5, durationSeconds: null }],
        removedIds: [],
      });
    });

    // Fehmi, 2026-12-07 (F): the suspending feedback always counts as crossed, whatever today's threshold is.
    it('K-14 treats the suspending feedback as crossed even when the threshold was raised since', () => {
      const result = run({
        rules: [redFlagRule('groin_numbness'), thresholdRule(10, 10)],
        planExercises: items,
        suspendingFeedback: { planExerciseId: 10, pain: 7, difficulty: 0 },
      });
      expect(result).toMatchObject({ kind: 'active', updated: [{ id: 11 }, { id: 12 }], removedIds: [] });
    });

    it('K-14 fails with ERR_INVALID_INPUT when no suspending feedback is passed (plan stays suspended)', () => {
      expect(run({ planExercises: items, suspendingFeedback: null })).toEqual({
        kind: 'failed',
        code: 'ERR_INVALID_INPUT',
        reason: 'suspending_feedback_missing',
      });
    });

    it('K-14 fails with ERR_INVALID_INPUT when the suspending feedback belongs to no plan exercise of this plan', () => {
      expect(run({ planExercises: items, suspendingFeedback: { planExerciseId: 999, pain: 9, difficulty: 9 } })).toEqual({
        kind: 'failed',
        code: 'ERR_INVALID_INPUT',
        reason: 'suspending_feedback_missing',
      });
    });

    it('K-14 a risky survey still terminates even without a suspending feedback (K-4 comes first)', () => {
      const result = run({ survey: makeSurvey({ recentSurgery: true }), suspendingFeedback: null });
      expect(result).toMatchObject({ kind: 'terminated', reason: 'risky' });
    });

    // Fehmi, 2026-12-07 (D)
    it('K-14 removes the exercise instead of raising a value when a rule minimum is above the current value', () => {
      const strict = intensityRule({ region: 'lower_back' }, { repsMin: 8 });
      const low = makePlanExercise({ id: 30, exerciseId: 1, day: 4, sets: 2, reps: 5, durationSeconds: null });
      const other = makePlanExercise({ id: 31, exerciseId: 2, day: 4 });
      const result = run({
        rules: [...rules, strict],
        planExercises: [low, other],
        suspendingFeedback: { planExerciseId: 30, pain: 9, difficulty: 0 },
      });
      expect(result).toEqual({ kind: 'active', updated: [], removedIds: [30] });
    });

    it('K-14 reduces (does not remove) when every current value is above the rule minimum', () => {
      const strict = intensityRule({ region: 'lower_back' }, { repsMin: 8 });
      const ok = makePlanExercise({ id: 30, exerciseId: 1, day: 4, sets: 2, reps: 9, durationSeconds: null });
      const other = makePlanExercise({ id: 31, exerciseId: 2, day: 4 });
      const result = run({
        rules: [...rules, strict],
        planExercises: [ok, other],
        suspendingFeedback: { planExerciseId: 30, pain: 9, difficulty: 0 },
      });
      expect(result).toMatchObject({ kind: 'active', updated: [{ id: 30, sets: 1, reps: 8, durationSeconds: null }] });
    });

    describe('timed exercises (İP-51a)', () => {
      it('K-14 removes a plan row whose own-measure value is null (bad data), never raising it', () => {
        const row = makePlanExercise({ id: 30, exerciseId: 3, day: 4, sets: 3, reps: 8, durationSeconds: null });
        const other = makePlanExercise({ id: 31, exerciseId: 2, day: 4 });
        const result = run({ planExercises: [row, other], latestFeedback: [{ planExerciseId: 30, pain: 9, difficulty: 0 }] });
        expect(result).toEqual({ kind: 'active', updated: [], removedIds: [30] });
      });

      it('K-14 removes a timed exercise that has no duration range (bad data)', () => {
        const noRange = makeExercise({ id: 4, measure: 'duration', repsMin: null, repsMax: null, durationMin: null, durationMax: null });
        const row = makePlanExercise({ id: 30, exerciseId: 4, day: 4, sets: 3, reps: null, durationSeconds: 60 });
        const other = makePlanExercise({ id: 31, exerciseId: 2, day: 4 });
        const result = run({
          exercises: [...exercises, noRange],
          planExercises: [row, other],
          latestFeedback: [{ planExerciseId: 30, pain: 9, difficulty: 0 }],
        });
        expect(result).toEqual({ kind: 'active', updated: [], removedIds: [30] });
      });

      const feedback = (planExerciseId: number) => ({ planExerciseId, pain: 9, difficulty: 0 });
      const other = makePlanExercise({ id: 31, exerciseId: 2, day: 4 });

      it('K-14 reduces sets and duration of a timed exercise and keeps reps null', () => {
        const row = makePlanExercise({ id: 30, exerciseId: 3, day: 4, sets: 3, reps: null, durationSeconds: 90 });
        const result = run({ planExercises: [row, other], latestFeedback: [feedback(30)] });
        expect(result).toEqual({ kind: 'active', updated: [{ ...row, sets: 1, reps: null, durationSeconds: 30 }], removedIds: [] });
      });

      it('K-14 judges "already at the minimum" on sets and duration only', () => {
        const row = makePlanExercise({ id: 30, exerciseId: 3, day: 4, sets: 1, reps: null, durationSeconds: 30 });
        const result = run({ planExercises: [row, other], latestFeedback: [feedback(30)] });
        expect(result).toEqual({ kind: 'active', updated: [], removedIds: [30] });
      });

      it('K-14 does not let a reps rule touch a timed exercise, and a duration rule raises its minimum', () => {
        const repsRule = intensityRule({}, { repsMin: 8 });
        const row = makePlanExercise({ id: 30, exerciseId: 3, day: 4, sets: 2, reps: null, durationSeconds: 90 });
        const first = run({ rules: [...rules, repsRule], planExercises: [row, other], latestFeedback: [feedback(30)] });
        expect(first).toMatchObject({ kind: 'active', updated: [{ id: 30, sets: 1, reps: null, durationSeconds: 30 }] });
        const durationRule = intensityRule({}, { durationMin: 45 });
        const second = run({ rules: [...rules, durationRule], planExercises: [row, other], latestFeedback: [feedback(30)] });
        expect(second).toMatchObject({ kind: 'active', updated: [{ id: 30, sets: 1, reps: null, durationSeconds: 45 }] });
      });
    });

    it('K-14 does not change days already done', () => {
      const result = run({
        planExercises: items,
        latestFeedback: [{ planExerciseId: 11, pain: 10, difficulty: 10 }],
      });
      expect(result).toEqual({
        kind: 'active',
        updated: [
          { ...items[1], sets: 1, reps: 5, durationSeconds: null },
          { ...items[2], sets: 1, reps: 5, durationSeconds: null },
        ],
        removedIds: [],
      });
      if (result.kind === 'active') expect(result.updated.map((u) => u.id)).not.toContain(10);
    });

    it('K-14 removes an exercise that is already at the minimum from the remaining days', () => {
      const atMinimum = makePlanExercise({ id: 30, exerciseId: 1, day: 4, sets: 1, reps: 5, durationSeconds: null });
      const other = makePlanExercise({ id: 31, exerciseId: 2, day: 4 });
      const result = run({
        planExercises: [atMinimum, other],
        latestFeedback: [{ planExerciseId: 30, pain: 9, difficulty: 0 }],
      });
      expect(result).toEqual({ kind: 'active', updated: [], removedIds: [30] });
    });

    it('K-14 reduces when only some values are above the minimum', () => {
      const partly = makePlanExercise({ id: 30, exerciseId: 1, day: 4, sets: 1, reps: 6, durationSeconds: null });
      const other = makePlanExercise({ id: 31, exerciseId: 2, day: 4 });
      const result = run({
        planExercises: [partly, other],
        latestFeedback: [{ planExerciseId: 30, pain: 9, difficulty: 0 }],
      });
      expect(result).toEqual({
        kind: 'active',
        updated: [{ ...partly, reps: 5 }],
        removedIds: [],
      });
    });

    it('K-14 takes the minimum from a stricter intensity_limit rule too', () => {
      const strict = intensityRule({ region: 'lower_back' }, { repsMin: 8 });
      const result = run({
        rules: [...rules, strict],
        planExercises: items,
        latestFeedback: [{ planExerciseId: 10, pain: 8, difficulty: 0 }],
      });
      expect(result).toMatchObject({
        kind: 'active',
        updated: [
          { id: 11, sets: 1, reps: 8, durationSeconds: null },
          { id: 12, sets: 1, reps: 8, durationSeconds: null },
        ],
      });
    });

    it('K-14 removes the exercise when the rules leave no allowed value (min above max)', () => {
      const impossible = intensityRule({}, { setsMin: 5 });
      const other = makePlanExercise({ id: 31, exerciseId: 2, day: 4 });
      const crossed = makePlanExercise({ id: 30, exerciseId: 1, day: 4 });
      const result = run({
        rules: [...rules, impossible],
        planExercises: [crossed, other],
        latestFeedback: [{ planExerciseId: 30, pain: 9, difficulty: 0 }],
      });
      expect(result).toMatchObject({ kind: 'active', removedIds: [30] });
    });

    // Fehmi, 2026-12-07 (E): a locked exercise that crossed the threshold is adjusted too, so it comes back safe.
    it('K-14 also reduces a locked exercise (K-17) that crossed the threshold', () => {
      const locked = makePlanExercise({ id: 30, exerciseId: 1, day: 4, locked: true, sets: 3 });
      const crossed = makePlanExercise({ id: 31, exerciseId: 2, day: 4, sets: 3 });
      const result = run({
        planExercises: [locked, crossed],
        latestFeedback: [
          { planExerciseId: 30, pain: 9, difficulty: 0 },
          { planExerciseId: 31, pain: 9, difficulty: 0 },
        ],
      });
      expect(result).toMatchObject({ kind: 'active', updated: [{ id: 30, sets: 1 }, { id: 31, sets: 1 }], removedIds: [] });
    });

    it('K-14 removes a locked exercise that crossed the threshold and is already at the minimum', () => {
      const locked = makePlanExercise({ id: 30, exerciseId: 1, day: 4, locked: true, sets: 1, reps: 5, durationSeconds: null });
      const other = makePlanExercise({ id: 31, exerciseId: 2, day: 4 });
      const result = run({
        planExercises: [locked, other],
        suspendingFeedback: { planExerciseId: 30, pain: 9, difficulty: 0 },
      });
      expect(result).toEqual({ kind: 'active', updated: [], removedIds: [30] });
    });

    it('K-14 leaves a locked exercise alone when it did not cross the threshold', () => {
      const locked = makePlanExercise({ id: 30, exerciseId: 1, day: 4, locked: true, sets: 3 });
      const crossed = makePlanExercise({ id: 31, exerciseId: 2, day: 4, sets: 3 });
      const result = run({
        planExercises: [locked, crossed],
        suspendingFeedback: { planExerciseId: 31, pain: 9, difficulty: 0 },
      });
      expect(result).toMatchObject({ kind: 'active', updated: [{ id: 31 }], removedIds: [] });
    });

    it('K-14 ignores other feedback for a plan exercise that is not in the plan', () => {
      const result = run({
        planExercises: items,
        suspendingFeedback: { planExerciseId: 20, pain: 9, difficulty: 0 },
        latestFeedback: [{ planExerciseId: 999, pain: 10, difficulty: 10 }],
      });
      expect(result).toEqual({
        kind: 'active',
        updated: [{ ...items[3], sets: 1, reps: 5, durationSeconds: null }],
        removedIds: [],
      });
    });

    it('K-14 terminates when no exercise remains after the adjustment', () => {
      const atMinimum = makePlanExercise({ id: 30, exerciseId: 1, day: 4, sets: 1, reps: 5, durationSeconds: null });
      const result = run({
        planExercises: [atMinimum],
        latestFeedback: [{ planExerciseId: 30, pain: 9, difficulty: 0 }],
      });
      expect(result).toEqual({ kind: 'terminated', reason: 'no_exercise_left' });
    });

    // Fehmi, 2026-12-07 (C): nothing left only because everything is done -> active, K-15 then completes the plan.
    it('K-14 stays active when every remaining exercise is already done (K-15 completes the plan)', () => {
      const result = run({
        planExercises: [makePlanExercise({ id: 30, done: true })],
        suspendingFeedback: { planExerciseId: 30, pain: 9, difficulty: 0 },
      });
      expect(result).toEqual({ kind: 'active', updated: [], removedIds: [] });
    });

    it('K-14 terminates when the only not-done exercises were removed, even if others are done', () => {
      const done = makePlanExercise({ id: 29, exerciseId: 2, done: true });
      const atMinimum = makePlanExercise({ id: 30, exerciseId: 1, day: 4, sets: 1, reps: 5, durationSeconds: null });
      const result = run({
        planExercises: [done, atMinimum],
        suspendingFeedback: { planExerciseId: 30, pain: 9, difficulty: 0 },
      });
      expect(result).toEqual({ kind: 'terminated', reason: 'no_exercise_left' });
    });

    it('K-14 does not change its inputs', () => {
      const copy = structuredClone(items);
      run({ planExercises: items, latestFeedback: [{ planExerciseId: 10, pain: 9, difficulty: 0 }] });
      expect(items).toEqual(copy);
    });
  });

  describe('unreadable data', () => {
    const crossing = [{ planExerciseId: 10, pain: 9, difficulty: 0 }];
    const planExercises = [makePlanExercise({ id: 10, exerciseId: 1, day: 2, sets: 3 })];

    // Fehmi, 2026-12-07: unreadable threshold rule -> failed, the plan stays suspended until the expert fixes the data.
    it('K-14 fails with ERR_RULE_NOT_FOUND when there is no readable threshold rule (plan stays suspended)', () => {
      const result = run({
        rules: [redFlagRule('groin_numbness')],
        planExercises,
        suspendingFeedback: crossing[0] ?? null,
      });
      expect(result).toEqual({ kind: 'failed', code: 'ERR_RULE_NOT_FOUND', reason: 'threshold_rule_not_found' });
    });

    it('K-14 fails with ERR_RULE_NOT_FOUND when a threshold rule has a NaN version', () => {
      const result = run({
        rules: [redFlagRule('groin_numbness'), thresholdRule(7, 9, Number.NaN)],
        planExercises,
        suspendingFeedback: crossing[0] ?? null,
      });
      expect(result).toEqual({ kind: 'failed', code: 'ERR_RULE_NOT_FOUND', reason: 'threshold_rule_not_found' });
    });

    it('K-14 fails with ERR_DB_CONNECTION when the exercises cannot be read', () => {
      expect(run({ exercises: null, planExercises, latestFeedback: crossing })).toEqual({
        kind: 'failed',
        code: 'ERR_DB_CONNECTION',
        reason: 'exercises_unreadable',
      });
    });

    it('K-14 fails with ERR_DB_CONNECTION when an exercise to adjust is not in the library', () => {
      expect(run({ exercises: [makeExercise({ id: 2 })], planExercises, latestFeedback: crossing })).toEqual({
        kind: 'failed',
        code: 'ERR_DB_CONNECTION',
        reason: 'exercises_unreadable',
      });
    });

    it('K-14 looks the exercise up by id and the version the plan was built with', () => {
      const v1 = makeExercise({ id: 1, version: 1, setsMin: 1, repsMin: 5 });
      const v2 = makeExercise({ id: 1, version: 2, setsMin: 2, repsMin: 6 });
      const planExercises = [
        makePlanExercise({ id: 10, exerciseId: 1, exerciseVersion: 1, day: 2, sets: 3, reps: 12, durationSeconds: null }),
      ];
      const result = run({
        exercises: [v1, v2],
        planExercises,
        latestFeedback: [{ planExerciseId: 10, pain: 9, difficulty: 0 }],
      });
      expect(result).toMatchObject({ kind: 'active', updated: [{ id: 10, sets: 1, reps: 5, durationSeconds: null }] });
    });

    it('K-14 fails when the version the plan was built with is missing from the library', () => {
      const result = run({
        exercises: [makeExercise({ id: 1, version: 2 })],
        planExercises: [makePlanExercise({ id: 10, exerciseId: 1, exerciseVersion: 1, day: 2, sets: 3 })],
        latestFeedback: [{ planExerciseId: 10, pain: 9, difficulty: 0 }],
      });
      expect(result).toEqual({ kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'exercises_unreadable' });
    });

    it('K-14 fails when (exercise id, version) appears twice in the library', () => {
      const result = run({
        exercises: [makeExercise({ id: 1, version: 1 }), makeExercise({ id: 1, version: 1 })],
        planExercises: [makePlanExercise({ id: 10, exerciseId: 1, exerciseVersion: 1, day: 2, sets: 3 })],
        latestFeedback: [{ planExerciseId: 10, pain: 9, difficulty: 0 }],
      });
      expect(result).toEqual({ kind: 'failed', code: 'ERR_DB_CONNECTION', reason: 'exercises_unreadable' });
    });

    it('K-14 fails with ERR_DB_CONNECTION when an intensity_limit rule is malformed', () => {
      const broken = intensityRule({ region: 'ankle' }, { setsMax: 1 });
      expect(run({ rules: [...rules, broken], planExercises, latestFeedback: crossing })).toEqual({
        kind: 'failed',
        code: 'ERR_DB_CONNECTION',
        reason: 'rules_unreadable',
      });
    });
  });
});
