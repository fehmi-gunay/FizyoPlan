import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bodyOf, buildAuthApp, resetAuthTables, validSignup } from '../helpers/auth-app.js';
import { closeTestDb } from '../helpers/test-db.js';

// KAPSAM § 4.3 K-1: the credential must be 8+ characters with at least one letter and one digit.
// Letters are Unicode letters, so Turkish letters count.

beforeEach(resetAuthTables);
afterAll(closeTestDb);

async function signupWithCredential(candidate: string) {
  const { agent } = buildAuthApp();
  return agent.post('/api/auth/signup').send({ ...validSignup, password: candidate });
}

describe('sign-up credential rule', () => {
  it.each(['short1a', 'onlyletters', '123456789'])('refuses %s', async (candidate) => {
    const res = await signupWithCredential(candidate);

    expect(res.status).toBe(400);
    expect(bodyOf(res).code).toBe('ERR_INVALID_INPUT');
    expect(Object.keys(bodyOf(res).fields as object)).toEqual(['password']);
  });

  it('counts Turkish letters as letters', async () => {
    const res = await signupWithCredential('şğüöçı1İİ');

    expect(res.status).toBe(201);
  });

  it('answers too_big for a value over 72 bytes (bcrypt would cut it): 40 Turkish letters and a digit', async () => {
    const res = await signupWithCredential(`${'ş'.repeat(40)}1`);

    expect(res.status).toBe(400);
    expect(bodyOf(res).fields).toEqual({ password: 'too_big' });
  });

  it('never echoes the value in the answer', async () => {
    const weak = 'tooweak';

    const res = await signupWithCredential(weak);

    expect(JSON.stringify(res.body)).not.toContain(weak);
  });
});
