import { describe, expect, it } from 'vitest';
import { createRateLimiter } from '../../src/middleware/rate-limit.js';
import { buildTestApp } from '../helpers/test-app.js';

// KAPSAM § 4.3 K-27: the helper later packages put on sign-in, password reset and plan requests.

function buildApp(limit: number, windowMs = 60_000) {
  return buildTestApp({
    routes: (app) => {
      app.post('/api/limited', createRateLimiter({ windowMs, limit }), (_req, res) => res.json({ ok: true }));
      app.get('/api/free', (_req, res) => res.json({ ok: true }));
    },
  });
}

describe('createRateLimiter', () => {
  it('lets requests through up to the limit', async () => {
    const { agent } = buildApp(2);

    expect((await agent.post('/api/limited')).status).toBe(200);
    expect((await agent.post('/api/limited')).status).toBe(200);
  });

  it('answers the next request with 429 ERR_RATE_LIMITED in the error contract', async () => {
    const { agent } = buildApp(2);
    await agent.post('/api/limited');
    await agent.post('/api/limited');

    const res = await agent.post('/api/limited');

    expect(res.status).toBe(429);
    expect(res.body).toEqual({ code: 'ERR_RATE_LIMITED' });
  });

  it('tells the client when to retry', async () => {
    const { agent } = buildApp(1);
    await agent.post('/api/limited');

    const res = await agent.post('/api/limited');

    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('only limits the routes it is put on', async () => {
    const { agent } = buildApp(1);
    await agent.post('/api/limited');
    await agent.post('/api/limited');

    expect((await agent.get('/api/free')).status).toBe(200);
  });

  it('counts per limiter instance, so two routes have separate budgets', async () => {
    const { agent } = buildTestApp({
      routes: (app) => {
        app.post('/api/a', createRateLimiter({ windowMs: 60_000, limit: 1 }), (_req, res) => res.json({ ok: true }));
        app.post('/api/b', createRateLimiter({ windowMs: 60_000, limit: 1 }), (_req, res) => res.json({ ok: true }));
      },
    });
    await agent.post('/api/a');

    expect((await agent.post('/api/a')).status).toBe(429);
    expect((await agent.post('/api/b')).status).toBe(200);
  });

  it('does not write a limited request to the log or ErrorLog (a client condition)', async () => {
    const { agent, logLines, errorLogEntries } = buildApp(1);
    await agent.post('/api/limited');
    await agent.post('/api/limited');

    expect(logLines).toEqual([]);
    expect(errorLogEntries).toEqual([]);
  });
  it('counts each client behind the proxy separately (X-Forwarded-For, one trusted hop)', async () => {
    const { agent } = buildApp(1);
    await agent.post('/api/limited').set('X-Forwarded-For', '203.0.113.1');

    expect((await agent.post('/api/limited').set('X-Forwarded-For', '203.0.113.1')).status).toBe(429);
    expect((await agent.post('/api/limited').set('X-Forwarded-For', '203.0.113.2')).status).toBe(200);
  });
});
