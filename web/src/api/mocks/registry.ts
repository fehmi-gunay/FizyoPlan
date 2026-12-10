// Dev-only API mocks (VITE_API_MOCK=1, `npm run dev`). Never part of a production build: `client.ts` loads this folder
// only through a dynamic import behind `import.meta.env.DEV`, and `scripts/check-no-mock.mjs` fails the build if the
// marker below reaches `dist/`. Each page area registers its handlers in `mocks/<area>.ts`.

// The check script looks for this exact text in `dist/`; keep it unique to the mock code.
export const MOCK_MARKER = 'fizyoplan-api-mock-code-marker';

export interface MockRequest {
  method: string;
  // The path as `apiRequest` got it ("/survey/options": no "/api", no query)
  path: string;
  query: URLSearchParams;
  params: Record<string, string>;
  body: unknown;
}

export interface MockResponse {
  status: number;
  // Success body, or the error contract `{ code: 'ERR_…', fields? }`
  body?: unknown;
}

export interface MockHandler {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  // Pattern with `:params`, e.g. '/plans/:planId'
  path: string;
  respond: (request: MockRequest) => MockResponse | Promise<MockResponse>;
  // Pretend network time (default 150 ms) so loading states can be seen
  delayMs?: number;
}

const handlers: MockHandler[] = [];

export function registerMocks(list: readonly MockHandler[]): void {
  handlers.push(...list);
}

function matchPattern(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split('/');
  const pathParts = path.split('/');
  if (patternParts.length !== pathParts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    const expected = patternParts[i];
    const actual = pathParts[i];
    if (expected.startsWith(':')) params[expected.slice(1)] = decodeURIComponent(actual);
    else if (expected !== actual) return null;
  }
  return params;
}

export interface MockMatch {
  handler: MockHandler;
  params: Record<string, string>;
}

export function findMock(method: string, path: string): MockMatch | null {
  for (const handler of handlers) {
    if (handler.method !== method) continue;
    const params = matchPattern(handler.path, path);
    if (params) return { handler, params };
  }
  return null;
}
