import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { spendCompareTime } from '../../src/auth/credentials.js';
import { buildAuthApp, resetAuthTables, validSignup } from '../helpers/auth-app.js';
import { closeTestDb } from '../helpers/test-db.js';

// KAPSAM § 4.3 K-2: an unknown email costs one bcrypt compare too, so the answer time does not give it away.

vi.mock('../../src/auth/credentials.js', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../src/auth/credentials.js')>();
  return { ...original, spendCompareTime: vi.fn(original.spendCompareTime) };
});

beforeEach(async () => {
  await resetAuthTables();
  vi.mocked(spendCompareTime).mockClear();
});
afterAll(closeTestDb);

describe('sign-in timing', () => {
  it('runs the dummy compare for an unknown email', async () => {
    const { agent } = buildAuthApp();

    await agent.post('/api/auth/signin').send({ email: 'nobody@example.com', password: validSignup.password });

    expect(spendCompareTime).toHaveBeenCalledTimes(1);
  });

  it('does not run it for a known email (the real compare runs instead)', async () => {
    const { agent } = buildAuthApp();
    await agent.post('/api/auth/signup').send(validSignup);

    await agent.post('/api/auth/signin').send({ email: validSignup.email, password: `${validSignup.password}x` });

    expect(spendCompareTime).not.toHaveBeenCalled();
  });
});
