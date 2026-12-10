// Entry of the mock layer: importing the area files registers their handlers. A new area's mocks file is added to
// this list by its package (the area file already exists, empty).
import './admin.ts';
import './auth.ts';
import './exercise-day.ts';
import './landing.ts';
import './panel-exercises.ts';
import './panel-review.ts';
import './panel-rules.ts';
import './password-reset.ts';
import './plan.ts';
import './profile.ts';
import './progress.ts';
import './reassessment.ts';
import './statistics.ts';
import './survey.ts';
import './sus.ts';
import './today.ts';
import { findMock, MOCK_MARKER, type MockResponse } from './registry.ts';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// Answers a request like the server would. An unknown path is a 404 `ERR_NOT_FOUND` with a console warning.
export async function answerFromMock(method: string, pathWithQuery: string, body: unknown): Promise<MockResponse> {
  const [path, search = ''] = pathWithQuery.split('?');
  const match = findMock(method, path);
  if (!match) {
    console.warn(`[${MOCK_MARKER}] no mock for ${method} ${path}`);
    return { status: 404, body: { code: 'ERR_NOT_FOUND' } };
  }
  await delay(match.handler.delayMs ?? 150);
  return match.handler.respond({ method, path, query: new URLSearchParams(search), params: match.params, body });
}
