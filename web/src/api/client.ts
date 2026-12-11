// API client: same-origin fetch on /api, JSON, cookies for the session (CLAUDE.md "Decisions").
// Error contract (fixed with the server package İP-05): an error answer is
//   { "code": "ERR_…", "fields"?: { "<dot.path>": "required" | "invalid" | "too_small" | "too_big" },
//     "conflict"?: { currentVersion, savedBy: { displayName } | null, savedAt } }   (conflict only with ERR_VERSION_CONFLICT)
// with an HTTP status. A network failure or a non-JSON answer is a connection error.

export type FieldReason = 'required' | 'invalid' | 'too_small' | 'too_big';
export type FieldErrors = Record<string, FieldReason>;

// Not a server code: the client uses it when the server could not be reached or did not answer in the contract.
export const CONNECTION_ERROR_CODE = 'ERR_CONNECTION';

const FIELD_REASONS: readonly string[] = ['required', 'invalid', 'too_small', 'too_big'];

export const VERSION_CONFLICT_CODE = 'ERR_VERSION_CONFLICT';

// The `conflict` object of an ERR_VERSION_CONFLICT answer (409, K-16): who saved which version, and when
export interface VersionConflict {
  currentVersion: number;
  savedBy: { displayName: string } | null;
  savedAt: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: FieldErrors;
  // Only with ERR_VERSION_CONFLICT, and only when the answer carried a well-formed object
  readonly conflict?: VersionConflict;

  constructor(status: number, code: string, fields: FieldErrors = {}, conflict?: VersionConflict) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.conflict = conflict;
  }

  // Status 0 = no answer from the server (network failure, or an answer that is not the JSON contract)
  get isConnectionError(): boolean {
    return this.code === CONNECTION_ERROR_CODE;
  }

  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function connectionError(): ApiError {
  return new ApiError(0, CONNECTION_ERROR_CODE);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseFields(value: unknown): FieldErrors {
  if (!isRecord(value)) return {};
  const fields: FieldErrors = {};
  for (const [path, reason] of Object.entries(value)) {
    if (typeof reason === 'string' && FIELD_REASONS.includes(reason)) {
      fields[path] = reason as FieldReason;
    }
  }
  return fields;
}

function parseConflict(value: unknown): VersionConflict | undefined {
  if (!isRecord(value)) return undefined;
  const { currentVersion, savedBy, savedAt } = value;
  if (typeof currentVersion !== 'number' || !Number.isInteger(currentVersion) || currentVersion < 1) return undefined;
  if (typeof savedAt !== 'string' || Number.isNaN(Date.parse(savedAt))) return undefined;
  if (savedBy === null) return { currentVersion, savedBy: null, savedAt };
  if (isRecord(savedBy) && typeof savedBy.displayName === 'string') {
    return { currentVersion, savedBy: { displayName: savedBy.displayName }, savedAt };
  }
  return undefined;
}

// Pure: turns the parsed body of an error answer into an ApiError. An answer outside the contract with status 5xx
// (e.g. the web server's 502 page while the API is down) is a server error; any other is a connection error.
export function parseErrorBody(status: number, body: unknown): ApiError {
  if (isRecord(body) && typeof body.code === 'string' && body.code.startsWith('ERR_')) {
    const conflict = body.code === VERSION_CONFLICT_CODE ? parseConflict(body.conflict) : undefined;
    return new ApiError(status, body.code, parseFields(body.fields), conflict);
  }
  if (status >= 500) return new ApiError(status, 'ERR_INTERNAL');
  return connectionError();
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text === '') return undefined;
  return JSON.parse(text) as unknown;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

// `path` starts with "/" and has no "/api" prefix: apiRequest('/health') calls /api/health.
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options;

  // Dev only (`VITE_API_MOCK=1 npm run dev`): the answer comes from `api/mocks/`. `import.meta.env.DEV` is replaced
  // by `false` in a production build, so this branch and the mock code are dropped from `dist/`
  // (`scripts/check-no-mock.mjs` checks it).
  if (import.meta.env.DEV && import.meta.env.VITE_API_MOCK === '1') {
    const { answerFromMock } = await import('./mocks/index.ts');
    const answer = await answerFromMock(method, path, body);
    signal?.throwIfAborted();
    if (answer.status >= 400) throw parseErrorBody(answer.status, answer.body);
    return answer.body as T;
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    // An aborted request is not an error to show: let it through unchanged
    if (signal?.aborted) throw error;
    throw connectionError();
  }

  let parsed: unknown;
  let readable = true;
  try {
    parsed = await readJson(response);
  } catch (error) {
    // An abort while the body is read stays an abort
    if (signal?.aborted) throw error;
    // A proxy error page (HTML) or a cut answer
    readable = false;
  }

  if (!response.ok) throw parseErrorBody(response.status, readable ? parsed : undefined);
  if (!readable) throw connectionError();
  return parsed as T;
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => apiRequest<T>(path, { signal }),
  post: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => apiRequest<T>(path, { method: 'DELETE' }),
};
