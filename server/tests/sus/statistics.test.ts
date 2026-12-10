import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { planReview } from '../../src/db/schema/panel-review.js';
import { susResponse } from '../../src/db/schema/sus.js';
import { susStatistics } from '../../src/domain/clinical/index.js';
import { examples, statisticsResponse } from '../../src/statistics/contract.js';
import { closeTestDb, db } from '../helpers/test-db.js';
import { seedExercise, signUp } from '../plan/helpers.js';
import { appAt, FIXED_NOW, insertItem, insertPlan, markDone, resetSusTables } from './helpers.js';

// K-20 U and D, K-21 SUS statistics, admin only (K-2), totals only (K-19). FIXED_NOW = 2027-03-15 13:00 Istanbul.

beforeEach(resetSusTables);
afterAll(async () => {
  await resetSusTables();
  await closeTestDb();
});

async function stats(now: Date = FIXED_NOW) {
  const admin = await signUp('admin');
  const res = await appAt(now).agent.get('/api/admin/statistics').set('Cookie', admin.cookie);
  expect(res.status).toBe(200);
  return statisticsResponse.parse(res.body);
}

async function addScores(scores: number[]) {
  for (const score of scores) {
    const u = await signUp();
    await db.insert(susResponse).values({ userId: u.id, answers: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3], score, createdAt: FIXED_NOW });
  }
}

describe('access', () => {
  it('admin only: 401 without a session, 403 for a user and an expert', async () => {
    expect((await appAt().agent.get('/api/admin/statistics')).status).toBe(401);
    for (const role of ['user', 'expert'] as const) {
      const other = await signUp(role);
      const res = await appAt().agent.get('/api/admin/statistics').set('Cookie', other.cookie);
      expect(res.status).toBe(403);
      expect(res.body).toEqual({ code: 'ERR_FORBIDDEN' });
    }
  });
});

describe('empty system', () => {
  it('matches the contract example "empty"', async () => {
    const body = await stats();
    expect(body).toEqual({ ...examples.empty, generatedAt: FIXED_NOW.toISOString() });
  });
});

describe('U (K-20): each plan by its latest expert decision', () => {
  it('counts every reviewed plan once; the latest decision wins', async () => {
    const e1 = await signUp('expert');
    const e2 = await signUp('expert');
    const owner = await signUp();
    const p1 = await insertPlan(owner.id, 'active', '2027-03-10');
    const p2 = await insertPlan(owner.id, 'completed', '2027-02-01');
    const p3 = await insertPlan(owner.id, 'terminated', '2027-01-01');
    await insertPlan(owner.id, 'pending_approval', null); // never reviewed
    const at = (minutes: number) => new Date(FIXED_NOW.getTime() + minutes * 60_000);
    await db.insert(planReview).values([
      { planId: p1, expertId: e1.id, decision: 'not_suitable', createdAt: at(1), updatedAt: at(1) },
      { planId: p1, expertId: e2.id, decision: 'suitable', createdAt: at(5), updatedAt: at(5) }, // latest: suitable
      { planId: p2, expertId: e1.id, decision: 'suitable', createdAt: at(1), updatedAt: at(1) },
      { planId: p3, expertId: e1.id, decision: 'suitable', createdAt: at(1), updatedAt: at(9) }, // latest of p3: suitable
      { planId: p3, expertId: e2.id, decision: 'not_suitable', createdAt: at(2), updatedAt: at(3) },
    ]);
    expect((await stats()).success.u).toEqual({ reviewedPlans: 3, suitablePlans: 3, percent: 100 });
    // a newer decision on p2 flips it to not_suitable
    await db.insert(planReview).values({ planId: p2, expertId: e2.id, decision: 'not_suitable', createdAt: at(20), updatedAt: at(20) });
    expect((await stats()).success.u).toEqual({ reviewedPlans: 3, suitablePlans: 2, percent: 66.7 });
  });
});

describe('D (K-20): done / planned items whose day has come, locked left out', () => {
  it('counts the right items', async () => {
    const owner = await signUp();
    const ex = await seedExercise();
    const ex2 = await seedExercise();
    const ex3 = await seedExercise();
    const locked = await seedExercise({ approvalRemoved: true });

    // A: running, day 1 = 03-10, today = 03-15 = week 1 day 6
    const a = await insertPlan(owner.id, 'active', '2027-03-10', '2027-04-06');
    const a1 = await insertItem(a, ex, 1, 1); // 03-10 done
    await markDone(a, a1);
    await insertItem(a, ex2, 1, 6); // 03-15 today, not done
    await insertItem(a, ex3, 1, 7); // 03-16 future: not planned yet
    await insertItem(a, locked, 1, 2); // locked: left out

    // B: completed: all items count
    const b = await insertPlan(owner.id, 'completed', '2027-02-01', '2027-02-28');
    const b1 = await insertItem(b, ex, 4, 7);
    await markDone(b, b1);
    await insertItem(b, ex2, 4, 7); // not done, counts

    // C: pending approval (never active): left out
    const c = await insertPlan(owner.id, 'pending_approval', null);
    await insertItem(c, ex, 1, 1);

    // D: terminated: a finished plan, every item counts (K-20, as in the progress API)
    const d = await insertPlan(owner.id, 'terminated', '2027-03-12', '2027-04-08');
    await insertItem(d, ex, 1, 1); // not done, counts
    await insertItem(d, ex2, 1, 7); // not done, counts although its day has not come

    expect((await stats()).success.d).toEqual({ plannedItems: 6, doneItems: 2, percent: 33.3 });
  });

  it('a plan past its end date counts all its items', async () => {
    const owner = await signUp();
    const ex = await seedExercise();
    const p = await insertPlan(owner.id, 'active', '2027-02-01', '2027-02-28');
    await insertItem(p, ex, 4, 7);
    expect((await stats()).success.d).toEqual({ plannedItems: 1, doneItems: 0, percent: 0 });
  });
});

describe('SUS statistics (K-21)', () => {
  it('n = 0 and n = 1: no statistics, no distribution', async () => {
    expect((await stats()).sus).toEqual({ n: 0, target: 15, benchmark: 68, stats: null, distribution: null });
    await addScores([80]);
    expect((await stats()).sus).toEqual({ n: 1, target: 15, benchmark: 68, stats: null, distribution: null });
  });

  it('computes mean, s, t, df, p and the distribution from the stored scores', async () => {
    const scores = [70, 75, 80, 85, 90];
    await addScores(scores);
    const { sus } = await stats();
    const expected = susStatistics(scores)!;
    expect(sus.n).toBe(5);
    expect(sus.stats).toMatchObject({ mean: 80, df: 4, result: 'higher' });
    expect(sus.stats!.sd).toBeCloseTo(expected.sd, 4);
    expect(sus.stats!.t).toBeCloseTo(expected.t!, 4);
    expect(sus.stats!.p).toBeCloseTo(expected.p!, 5);
    expect(sus.distribution!.map((bin) => bin.count)).toEqual([0, 0, 0, 2, 2, 1]);
  });

  it('all scores equal: sd 0, t / p / result null', async () => {
    await addScores([75, 75, 75]);
    const { sus } = await stats();
    expect(sus.stats).toEqual({ mean: 75, sd: 0, t: null, df: 2, p: null, result: null });
  });
});

describe('plans by status and anonymity', () => {
  it('lists every status, also with 0, and totals them', async () => {
    const owner = await signUp();
    await insertPlan(owner.id, 'pending_approval', null);
    await insertPlan(owner.id, 'active', '2027-03-10');
    await insertPlan(owner.id, 'active', '2027-03-11');
    await insertPlan(owner.id, 'terminated', '2027-01-01');
    const { plans } = await stats();
    expect(plans).toEqual({
      total: 4,
      byStatus: { pending_approval: 1, active: 2, suspended: 0, under_review: 0, completed: 0, terminated: 1 },
    });
  });

  it("carries totals only: no person's answers, name or email (K-19, K-21)", async () => {
    await addScores([60, 80]);
    const admin = await signUp('admin');
    const res = await appAt().agent.get('/api/admin/statistics').set('Cookie', admin.cookie);
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/example\.com|firstName|lastName|answers|userId|email/);
  });
});
