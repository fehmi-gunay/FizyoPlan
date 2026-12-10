import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { validate } from '../../src/middleware/validate.js';
import { buildTestApp } from '../helpers/test-app.js';

// KAPSAM § 4.4 K-3: missing or invalid fields are reported per field with ERR_INVALID_INPUT.

const profileSchema = z.object({
  firstName: z.string().min(1).max(10),
  age: z.number().int().min(18).max(120),
  email: z.email(),
  contact: z.object({ phone: z.string() }).optional(),
  tags: z.array(z.string()).max(2).optional(),
});

function buildApp() {
  return buildTestApp({
    routes: (app) => {
      app.post('/api/profile', validate({ body: profileSchema }), (req, res) => {
        res.json({ received: req.body as unknown });
      });
      app.get(
        '/api/items/:id',
        validate({
          params: z.object({ id: z.coerce.number().int().positive() }),
          query: z.object({ page: z.coerce.number().int().min(1).default(1) }),
        }),
        (req, res) => {
          res.json({ params: req.params, query: req.query });
        },
      );
    },
  });
}

describe('validate middleware', () => {
  it('passes a valid body on and gives the handler the parsed value', async () => {
    const { agent } = buildApp();

    const res = await agent.post('/api/profile').send({ firstName: 'Ayse', age: 30, email: 'a@b.co' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: { firstName: 'Ayse', age: 30, email: 'a@b.co' } });
  });

  it('strips fields the schema does not list (the allowlist behind KAPSAM § 4.3 K-2)', async () => {
    const { agent } = buildApp();

    const res = await agent
      .post('/api/profile')
      .send({ firstName: 'Ayse', age: 30, email: 'a@b.co', role: 'admin', userId: 1 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: { firstName: 'Ayse', age: 30, email: 'a@b.co' } });
  });

  it('reports a missing field as required', async () => {
    const { agent } = buildApp();

    const res = await agent.post('/api/profile').send({ age: 30, email: 'a@b.co' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { firstName: 'required' } });
  });

  it('reports a wrong type and a bad format as invalid', async () => {
    const { agent } = buildApp();

    const res = await agent.post('/api/profile').send({ firstName: 'Ayse', age: 'thirty', email: 'nope' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { age: 'invalid', email: 'invalid' } });
  });

  it('reports a value below or above its limits as too_small / too_big', async () => {
    const { agent } = buildApp();

    const res = await agent
      .post('/api/profile')
      .send({ firstName: 'AVeryLongFirstName', age: 12, email: 'a@b.co', tags: ['a', 'b', 'c'] });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      code: 'ERR_INVALID_INPUT',
      fields: { firstName: 'too_big', age: 'too_small', tags: 'too_big' },
    });
  });

  it('reports an empty string that must not be empty as too_small', async () => {
    const { agent } = buildApp();

    const res = await agent.post('/api/profile').send({ firstName: '', age: 30, email: 'a@b.co' });

    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { firstName: 'too_small' } });
  });

  it('uses dot paths for nested fields and array positions', async () => {
    const { agent } = buildApp();

    const res = await agent
      .post('/api/profile')
      .send({ firstName: 'Ayse', age: 30, email: 'a@b.co', contact: {}, tags: [1] });

    expect(res.body).toEqual({
      code: 'ERR_INVALID_INPUT',
      fields: { 'contact.phone': 'required', 'tags.0': 'invalid' },
    });
  });

  it('treats a body that is not an object as invalid on the source name', async () => {
    const { agent } = buildApp();

    const res = await agent.post('/api/profile').send([1, 2]);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { body: 'invalid' } });
  });

  it('treats a missing body as required', async () => {
    const { agent } = buildApp();

    const res = await agent.post('/api/profile');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { body: 'required' } });
  });

  it('validates params and query and hands the handler the coerced values', async () => {
    const { agent } = buildApp();

    const ok = await agent.get('/api/items/7?page=2');
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ params: { id: 7 }, query: { page: 2 } });

    const defaulted = await agent.get('/api/items/7');
    expect(defaulted.body).toEqual({ params: { id: 7 }, query: { page: 1 } });
  });

  it('reports a bad param or query value per field', async () => {
    const { agent } = buildApp();

    const res = await agent.get('/api/items/abc?page=0');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { id: 'invalid', page: 'too_small' } });
  });

  it('does not log or record a validation failure (a client error, not a server fault)', async () => {
    const { agent, logLines, errorLogEntries } = buildApp();

    await agent.post('/api/profile').send({});

    expect(logLines).toEqual([]);
    expect(errorLogEntries).toEqual([]);
  });
  it('names the source, not the client key, for unknown keys and invalid record keys', async () => {
    const { agent } = buildTestApp({
      routes: (app) => {
        app.post('/api/strict', validate({ body: z.strictObject({ a: z.string() }) }), (_req, res) => res.json({}));
        app.post('/api/record', validate({ body: z.record(z.string().max(5), z.string()) }), (_req, res) => res.json({}));
      },
    });
    const longKey = 'k'.repeat(5000);

    const strict = await agent.post('/api/strict').send({ a: 'x', [longKey]: 1, second: 2 });
    const record = await agent.post('/api/record').send({ [longKey]: 'v' });

    expect(strict.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { body: 'invalid' } });
    expect(record.body).toEqual({ code: 'ERR_INVALID_INPUT', fields: { body: 'invalid' } });
    expect(JSON.stringify([strict.body, record.body])).not.toContain('kkkk');
  });

  it('treats a POST without a body as an empty object', async () => {
    const { agent } = buildTestApp({
      routes: (app) => {
        app.post('/api/no-body', validate({ body: z.object({}) }), (req, res) => {
          res.json({ received: req.body as unknown });
        });
      },
    });

    const res = await agent.post('/api/no-body');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: {} });
  });
});
