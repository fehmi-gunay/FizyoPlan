import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pingDb, pool } from '../src/db/client.js';

describe('GET /api/health', () => {
  afterAll(async () => {
    await pool.end();
  });

  it('answers ok when the test database is reachable', async () => {
    const res = await request(createApp({ pingDb })).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('answers 503 with an error code when the database is down', async () => {
    const failingPing = () => Promise.reject(new Error('connection refused'));

    const res = await request(createApp({ pingDb: failingPing })).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'error', code: 'ERR_DB_UNAVAILABLE' });
  });

  it('sends the helmet security headers', async () => {
    const res = await request(createApp({ pingDb })).get('/api/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
