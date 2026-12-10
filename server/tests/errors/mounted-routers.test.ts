import { describe, expect, it } from 'vitest';
import { mountRoutes } from '../../src/routes.js';
import { buildTestApp } from '../helpers/test-app.js';

// Every area router is mounted (empty); an unknown route under any prefix still reaches the 404 handler.
const PREFIXES = [
  '/api/plans',
  '/api/today',
  '/api/exercise-day/1', // the area has a GET /:id, so the unknown route is one level deeper
  '/api/reassessment',
  '/api/progress',
  '/api/password-reset',
  '/api/profile',
  '/api/sus',
  '/api/panel/rules',
  '/api/panel/plans',
  '/api/admin',
  '/api/admin/statistics',
  '/api/survey/options',
  '/api/surveys/current',
  '/api/nothing-here',
];

describe('empty area routers', () => {
  it.each(PREFIXES)('answers ERR_NOT_FOUND for an unknown route under %s', async (prefix) => {
    const { agent } = buildTestApp({ routes: mountRoutes });

    const res = await agent.get(`${prefix}/unknown`);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ code: 'ERR_NOT_FOUND' });
  });
});
