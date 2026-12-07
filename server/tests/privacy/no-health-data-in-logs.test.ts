import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorLog } from '../../src/db/schema/error-log.js';
import { createErrorLogWriter } from '../../src/errors/error-log.js';
import { validate } from '../../src/middleware/validate.js';
import { buildTestApp } from '../helpers/test-app.js';
import { clearTables, closeTestDb, db } from '../helpers/test-db.js';

// KAPSAM § 4.7 K-26 🧪: health data (survey values, pain, difficulty, notes, conditions) never appears in logs,
// error messages or the error log. The error log holds only the operation type, the ERR_ code and the time.

// Values chosen so that they cannot occur by accident in a log line or an ERR_ code
const SURVEY = {
  painLevel: 7314,
  difficulty: 6218,
  notes: 'sol dizim geceleri sizliyor-QX17',
  conditions: ['osteoporoz-QX18'],
  birthDate: '1987-03-29',
  weight: 83.4417,
};
const LEAKS = [
  '7314',
  '6218',
  'sizliyor-QX17',
  'osteoporoz-QX18',
  '1987-03-29',
  '83.4417',
  // property names of the health fields
  'painLevel',
  'difficulty',
  'notes',
  'conditions',
  'birthDate',
];

const surveySchema = z.object({
  painLevel: z.number().int().min(0).max(10),
  difficulty: z.number().int().min(0).max(10),
  notes: z.string().max(500),
  conditions: z.array(z.string().max(30)),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weight: z.number().min(20).max(300),
});

function buildApp() {
  const kit = buildTestApp({
    recordError: createErrorLogWriter(db),
    routes: (app) => {
      app.post('/api/surveys', validate({ body: surveySchema }), () => {
        // Passes validation only when the values are fine; the next route is the one that throws on purpose
      });
      app.post('/api/surveys/explode', (req) => {
        // A careless handler: the error message is built from the survey values
        const body = req.body as typeof SURVEY;
        throw new Error(`could not save pain ${body.painLevel} notes ${body.notes} conditions ${body.conditions.join()}`);
      });
    },
  });
  return kit;
}

async function readErrorLogRows() {
  return db.select().from(errorLog);
}

// System keys hold random or time-based digits (UUID, timestamp, row id) that can contain a number such as 7314
// by chance, so they are left out of the search. Their format is asserted first: a request id taken from a client
// header, or any other value in these keys, would fail here instead of hiding in the excluded part.
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function searchableLogs(lines: string[]): string {
  return lines
    .map((line) => {
      const { time, requestId, ...rest } = JSON.parse(line) as Record<string, unknown>;
      expect(time).toMatch(ISO_TIME);
      if (requestId !== undefined) expect(requestId).toMatch(UUID);
      return JSON.stringify(rest);
    })
    .join('\n');
}
async function searchableRows(): Promise<string> {
  return (await readErrorLogRows())
    .map(({ id, createdAt, ...rest }) => {
      expect(Number.isInteger(id)).toBe(true);
      expect(createdAt).toBeInstanceOf(Date);
      return JSON.stringify(rest);
    })
    .join('\n');
}

describe('no health data in logs, error messages or the error log (KAPSAM § 4.7 K-26)', () => {
  beforeEach(async () => {
    await clearTables(errorLog);
  });

  afterAll(async () => {
    await clearTables(errorLog);
    await closeTestDb();
  });

  it('a survey that fails validation leaks nothing into the response, the log or ErrorLog', async () => {
    const { agent, logLines } = buildApp();

    const res = await agent.post('/api/surveys?painLevel=7314&notes=sizliyor-QX17').send(SURVEY);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'ERR_INVALID_INPUT' });
    // The field names are part of the contract (the web shows them); the values are not
    const answered = JSON.stringify(res.body);
    for (const value of ['7314', '6218', 'sizliyor-QX17', 'osteoporoz-QX18', '1987-03-29', '83.4417']) {
      expect(answered).not.toContain(value);
    }
    const written = [searchableLogs(logLines), await searchableRows()].join('\n');
    for (const leak of LEAKS) expect(written).not.toContain(leak);
  });

  it('a request that throws with the values in the error message leaks nothing', async () => {
    const { agent, logLines } = buildApp();

    const res = await agent.post('/api/surveys/explode?painLevel=7314').send(SURVEY);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ code: 'ERR_INTERNAL' });
    for (const leak of LEAKS) expect(res.text).not.toContain(leak);

    // The failure itself is recorded: operation type + code + time, and nothing more
    const rows = await readErrorLogRows();
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0] ?? {}).sort()).toEqual(['code', 'createdAt', 'id', 'operation']);
    expect(rows[0]).toMatchObject({ operation: 'POST /api/surveys/explode', code: 'ERR_INTERNAL' });
    expect(rows[0]?.createdAt).toBeInstanceOf(Date);

    const written = [searchableLogs(logLines), await searchableRows()].join('\n');
    for (const leak of LEAKS) expect(written).not.toContain(leak);
    expect(logLines).toHaveLength(1);
  });

  it('malformed JSON that contains health values leaks nothing', async () => {
    const { agent, logLines } = buildApp();

    const res = await agent
      .post('/api/surveys')
      .set('Content-Type', 'application/json')
      .send('{"painLevel": 7314, "notes": "sizliyor-QX17", ');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'ERR_INVALID_INPUT' });
    const written = [res.text, searchableLogs(logLines), await searchableRows()].join('\n');
    for (const leak of LEAKS) expect(written).not.toContain(leak);
  });
});
