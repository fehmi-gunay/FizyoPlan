import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HealthProfile, Plan, UserPainRegion } from '../../src/models';
import { api, auth, closeDb, createUser, PASSWORD, resetDb, saveProfile } from '../helpers';

beforeAll(resetDb);
afterAll(closeDb);

describe('GET /api/health', () => {
  it('server and database are up', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'up' });
  });
});

describe('general error behaviour', () => {
  it('unknown route → 404 NOT_FOUND', async () => {
    const res = await api().get('/api/yok-boyle-bir-uc');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('bozuk JSON → 400 BAD_REQUEST', async () => {
    const res = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('body over 100kb → 413 PAYLOAD_TOO_LARGE', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'a@b.com', password: 'x'.repeat(150_000) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});

describe('register / login', () => {
  const email = 'Ayse@Test.com';

  it('register returns 201 + token, email is lowercased, no password hash returned', async () => {
    const res = await api().post('/api/auth/register').send({ email, password: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: 'ayse@test.com', role: 'user' });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('registering again with the same email → 409', async () => {
    const res = await api().post('/api/auth/register').send({ email: 'ayse@test.com', password: PASSWORD });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it.each([
    ['kısa parola', { email: 'k1@test.com', password: 'abc12' }],
    ['rakamsız parola', { email: 'k2@test.com', password: 'sadeceharf' }],
    ['harfsiz parola', { email: 'k3@test.com', password: '12345678' }],
    ['geçersiz e-posta', { email: 'eposta-degil', password: PASSWORD }],
  ])('geçersiz kayıt → 400 (%s)', async (_n, body) => {
    const res = await api().post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('login with correct credentials → 200', async () => {
    const res = await api().post('/api/auth/login').send({ email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it('wrong password and unknown user get the same 401', async () => {
    const wrong = await api().post('/api/auth/login').send({ email, password: 'yanlis1234' });
    const missing = await api().post('/api/auth/login').send({ email: 'yok@test.com', password: PASSWORD });
    expect(wrong.status).toBe(401);
    expect(missing.status).toBe(401);
    expect(wrong.body.error.message).toBe(missing.body.error.message);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the user for a token', async () => {
    const u = await createUser();
    const res = await api().get('/api/auth/me').set(auth(u.token));
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: u.id, email: u.email, role: 'user' });
  });

  it('no token → 401, invalid token → 401', async () => {
    expect((await api().get('/api/auth/me')).status).toBe(401);
    expect((await api().get('/api/auth/me').set(auth('bozuk.token.degeri'))).status).toBe(401);
  });

  it('role is read from the DB: after a role change the same token carries the new role', async () => {
    const u = await createUser('physio');
    const res = await api().get('/api/auth/me').set(auth(u.token));
    expect(res.body.user.role).toBe('physio');
  });
});

describe('PUT /api/auth/password', () => {
  it('changes with the correct current password → 204, login works with the new password', async () => {
    const u = await createUser();
    const res = await api().put('/api/auth/password').set(auth(u.token)).send({ currentPassword: PASSWORD, newPassword: 'yeniParola99' });
    expect(res.status).toBe(204);
    expect((await api().post('/api/auth/login').send({ email: u.email, password: PASSWORD })).status).toBe(401);
    expect((await api().post('/api/auth/login').send({ email: u.email, password: 'yeniParola99' })).status).toBe(200);
  });

  it('wrong current password → 403 INVALID_PASSWORD', async () => {
    const u = await createUser();
    const res = await api().put('/api/auth/password').set(auth(u.token)).send({ currentPassword: 'yanlis1234', newPassword: 'yeniParola99' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('INVALID_PASSWORD');
  });

  it('weak new password → 400', async () => {
    const u = await createUser();
    const res = await api().put('/api/auth/password').set(auth(u.token)).send({ currentPassword: PASSWORD, newPassword: 'kisa' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/auth/me (hesap silme, KVKK)', () => {
  it('wrong confirmation password → 403 INVALID_PASSWORD, account stays', async () => {
    const u = await createUser();
    const res = await api().delete('/api/auth/me').set(auth(u.token)).send({ password: 'yanlis1234' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('INVALID_PASSWORD');
    expect((await api().get('/api/auth/me').set(auth(u.token))).status).toBe(200);
  });

  it('account and all health data are deleted; the old token gets 401', async () => {
    const u = await createUser();
    expect((await saveProfile(u.token)).status).toBe(200);
    const gen = await api().post('/api/plans/generate').set(auth(u.token)).send({ type: 'daily' });
    expect(gen.status).toBe(201);

    const res = await api().delete('/api/auth/me').set(auth(u.token)).send({ password: PASSWORD });
    expect(res.status).toBe(204);

    expect((await api().get('/api/auth/me').set(auth(u.token))).status).toBe(401);
    expect(await HealthProfile.count({ where: { userId: u.id } })).toBe(0);
    expect(await UserPainRegion.count({ where: { userId: u.id } })).toBe(0);
    expect(await Plan.count({ where: { userId: u.id } })).toBe(0);
  });
});
