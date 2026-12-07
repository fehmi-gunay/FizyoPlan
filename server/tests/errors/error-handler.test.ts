import express from 'express';
import { describe, expect, it } from 'vitest';
import { mountRouter } from '../../src/middleware/mount-router.js';
import { AppError } from '../../src/errors/app-error.js';
import { ERROR_CODES } from '../../src/errors/codes.js';
import { buildTestApp } from '../helpers/test-app.js';

// The error contract the web app (İP-06) builds against:
// { "code": "ERR_…", "fields"?: { "<dot.path>": "required" | "invalid" | "too_small" | "too_big" } }

describe('ERR_ codes', () => {
  it('lists every code KAPSAM names plus the generic ones', () => {
    expect(ERROR_CODES).toEqual(
      expect.arrayContaining([
        'ERR_INVALID_INPUT',
        'ERR_AGE_RESTRICTED',
        'ERR_EMAIL_EXISTS',
        'ERR_FORBIDDEN',
        'ERR_RULE_NOT_FOUND',
        'ERR_PLAN_NOT_CREATED',
        'ERR_AI_TIMEOUT',
        'ERR_AI_INVALID_RESPONSE',
        'ERR_AI_UNAVAILABLE',
        'ERR_DB_CONNECTION',
        'ERR_INVALID_STATE',
        'ERR_DB_UNAVAILABLE',
        'ERR_INTERNAL',
        'ERR_NOT_FOUND',
        'ERR_RATE_LIMITED',
      ]),
    );
  });

  it('gives an AppError the default HTTP status of its code', () => {
    expect(new AppError('ERR_FORBIDDEN').status).toBe(403);
    expect(new AppError('ERR_NOT_FOUND').status).toBe(404);
    expect(new AppError('ERR_RATE_LIMITED').status).toBe(429);
    expect(new AppError('ERR_INTERNAL').status).toBe(500);
  });
});

describe('error handler', () => {
  it('answers a thrown AppError with its code and status only', async () => {
    const { agent, errorLogEntries } = buildTestApp({
      routes: (app) => {
        app.get('/api/probe', () => {
          throw new AppError('ERR_FORBIDDEN');
        });
      },
    });

    const res = await agent.get('/api/probe');

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ code: 'ERR_FORBIDDEN' });
    // A client error is not a server fault: no ErrorLog row
    expect(errorLogEntries).toEqual([]);
  });

  it('includes field errors when the AppError carries them', async () => {
    const { agent } = buildTestApp({
      routes: (app) => {
        app.get('/api/probe', () => {
          throw new AppError('ERR_INVALID_INPUT', { fields: { 'profile.email': 'invalid' } });
        });
      },
    });

    const res = await agent.get('/api/probe');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { 'profile.email': 'invalid' } });
  });

  it('answers an async rejection like a thrown error', async () => {
    const { agent } = buildTestApp({
      routes: (app) => {
        app.get('/api/probe', async () => {
          await Promise.resolve();
          throw new AppError('ERR_INVALID_STATE');
        });
      },
    });

    const res = await agent.get('/api/probe');

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ code: 'ERR_INVALID_STATE' });
  });

  it('answers an unknown error with 500 ERR_INTERNAL and never its message or stack', async () => {
    const { agent } = buildTestApp({
      routes: (app) => {
        app.get('/api/probe', () => {
          throw new Error('column notes exploded at /srv/app/secret.ts');
        });
      },
    });

    const res = await agent.get('/api/probe');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ code: 'ERR_INTERNAL' });
    expect(res.text).not.toContain('exploded');
    expect(res.text).not.toContain('secret.ts');
  });

  it('writes a server error to the logger and to ErrorLog with operation, code and time only', async () => {
    const { agent, logLines, errorLogEntries } = buildTestApp({
      routes: (app) => {
        app.post('/api/surveys/:id', () => {
          throw new Error('boom');
        });
      },
    });

    await agent.post('/api/surveys/QXpath?token=QXquery').send({});

    expect(errorLogEntries).toHaveLength(1);
    expect(errorLogEntries[0]).toEqual({ operation: 'POST /api/surveys/:id', code: 'ERR_INTERNAL' });

    const line = JSON.parse(logLines[0] ?? '{}') as Record<string, unknown>;
    expect(line).toMatchObject({
      level: 'error',
      code: 'ERR_INTERNAL',
      status: 500,
      method: 'POST',
      route: '/api/surveys/:id',
    });
    expect(line).toHaveProperty('time');
    expect(line).toHaveProperty('requestId');
    // Neither the raw URL (path parameter, query value) nor the error message is written
    expect(logLines.join('\n')).not.toContain('QXpath');
    expect(logLines.join('\n')).not.toContain('QXquery');
    expect(logLines.join('\n')).not.toContain('boom');
  });

  it('still answers when writing ErrorLog fails', async () => {
    const { agent, logLines } = buildTestApp({
      recordError: () => Promise.reject(new Error('database is down')),
      routes: (app) => {
        app.get('/api/probe', () => {
          throw new Error('boom');
        });
      },
    });

    const res = await agent.get('/api/probe');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ code: 'ERR_INTERNAL' });
    expect(logLines.join('\n')).not.toContain('database is down');
  });

  it('answers malformed JSON with 400 ERR_INVALID_INPUT', async () => {
    const { agent } = buildTestApp({
      routes: (app) => {
        app.post('/api/probe', (_req, res) => res.json({ ok: true }));
      },
    });

    const res = await agent.post('/api/probe').set('Content-Type', 'application/json').send('{"pain": ');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT' });
  });

  it('answers a too large body with 413 ERR_INVALID_INPUT', async () => {
    const { agent } = buildTestApp({
      routes: (app) => {
        app.post('/api/probe', (_req, res) => res.json({ ok: true }));
      },
    });

    const res = await agent.post('/api/probe').send({ notes: 'x'.repeat(200_000) });

    expect(res.status).toBe(413);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT' });
  });

  it('answers an unknown /api route with 404 ERR_NOT_FOUND', async () => {
    const { agent, errorLogEntries } = buildTestApp();

    const res = await agent.get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ code: 'ERR_NOT_FOUND' });
    expect(errorLogEntries).toEqual([]);
  });

  it('leaves non-/api paths to the web server (plain Express 404)', async () => {
    const { agent } = buildTestApp();

    const res = await agent.get('/somewhere');

    expect(res.status).toBe(404);
    expect(res.body).not.toHaveProperty('code');
  });

  it('keeps a mounted express.Router working', async () => {
    const router = express.Router();
    router.get('/ping', (_req, res) => res.json({ pong: true }));
    const { agent } = buildTestApp({ routes: (app) => app.use('/api/sub', router) });

    const res = await agent.get('/api/sub/ping');

    expect(res.body).toEqual({ pong: true });
  });
  it('logs the full route pattern for a router mounted with mountRouter', async () => {
    const router = express.Router();
    router.get('/:planId', () => {
      throw new Error('boom');
    });
    const { agent, errorLogEntries, logLines } = buildTestApp({
      routes: (app) => mountRouter(app, '/api/users/:userId/plans', router),
    });

    await agent.get('/api/users/5/plans/9');

    expect(errorLogEntries).toEqual([{ operation: 'GET /api/users/:userId/plans/:planId', code: 'ERR_INTERNAL' }]);
    expect(logLines.join('\n')).toContain('/api/users/:userId/plans/:planId');
    expect(logLines.join('\n')).not.toContain('"route":"/:planId"');
  });

  it('answers a client error from a body parser as 4xx and does not write ErrorLog', async () => {
    const { agent, errorLogEntries } = buildTestApp({
      routes: (app) => {
        app.post('/api/probe', (_req, res) => res.json({ ok: true }));
      },
    });

    const charset = await agent
      .post('/api/probe')
      .set('Content-Type', 'application/json; charset=latin1')
      .send('{}');
    const encoding = await agent.post('/api/probe').set('Content-Encoding', 'x-foo').send({});

    expect(charset.status).toBe(415);
    expect(charset.body).toEqual({ code: 'ERR_INVALID_INPUT' });
    expect(encoding.status).toBe(415);
    expect(encoding.body).toEqual({ code: 'ERR_INVALID_INPUT' });
    expect(errorLogEntries).toEqual([]);
  });

  it('answers a bad percent-encoded path parameter as 400 and does not write ErrorLog', async () => {
    const { agent, errorLogEntries } = buildTestApp({
      routes: (app) => {
        app.get('/api/item/:id', (_req, res) => res.json({ ok: true }));
      },
    });

    const res = await agent.get('/api/item/%E0%A4%A');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT' });
    expect(errorLogEntries).toEqual([]);
  });
  it('does not keep a mount path after a router passes the request on', async () => {
    const admin = express.Router();
    admin.get('/only', (_req, res) => res.json({ ok: true }));
    const { agent, errorLogEntries } = buildTestApp({
      routes: (app) => {
        mountRouter(app, '/api', admin);
        app.get('/api/after', () => {
          throw new Error('boom');
        });
      },
    });

    await agent.get('/api/after');

    expect(errorLogEntries).toEqual([{ operation: 'GET /api/after', code: 'ERR_INTERNAL' }]);
  });

  it('uses the mount path of the router that handled the request when two routers share a path', async () => {
    const one = express.Router();
    one.get('/one', (_req, res) => res.json({ ok: true }));
    const two = express.Router();
    two.get('/two', () => {
      throw new Error('boom');
    });
    const { agent, errorLogEntries } = buildTestApp({
      routes: (app) => {
        mountRouter(app, '/api/x', one);
        mountRouter(app, '/api/x', two);
      },
    });

    await agent.get('/api/x/two');

    expect(errorLogEntries).toEqual([{ operation: 'GET /api/x/two', code: 'ERR_INTERNAL' }]);
  });
  it('puts the previous mount path back when a router skips itself with next("router")', async () => {
    const skipping = express.Router();
    skipping.use((_req, _res, next) => {
      next('router');
    });
    const { agent, errorLogEntries } = buildTestApp({
      routes: (app) => {
        mountRouter(app, '/api', skipping);
        app.get('/api/after', () => {
          throw new Error('boom');
        });
      },
    });

    await agent.get('/api/after');

    expect(errorLogEntries).toEqual([{ operation: 'GET /api/after', code: 'ERR_INTERNAL' }]);
  });

  it('answers an unknown /API path (any letter case, like Express routing) with the contract', async () => {
    const { agent } = buildTestApp();

    const res = await agent.get('/API/nothing');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ code: 'ERR_NOT_FOUND' });
  });
});
