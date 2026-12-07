import { randomUUID } from 'node:crypto';
import type { ErrorRequestHandler, Request, RequestHandler } from 'express';
import { AppError, type FieldErrors } from '../errors/app-error.js';
import type { ErrorCode } from '../errors/codes.js';
import type { RecordError } from '../errors/error-log.js';
import type { Logger } from '../logging/logger.js';

/** The one shape of every error answer; the web app (İP-06) is built against it. */
export interface ErrorBody {
  code: ErrorCode;
  fields?: FieldErrors;
}

/** Gives every request an id and a start time for the log line; the id also goes back as `X-Request-Id`. */
export const requestContext: RequestHandler = (_req, res, next) => {
  res.locals.requestId = randomUUID();
  res.locals.startedAt = Date.now();
  res.setHeader('X-Request-Id', res.locals.requestId as string);
  next();
};

/** Unknown `/api` routes answer with the contract; other paths fall through to the web server's own 404. */
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    next(new AppError('ERR_NOT_FOUND'));
    return;
  }
  next();
};

/** body-parser errors carry a `type`; malformed JSON and a too large body are the client's fault. */
function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  const type = (err as { type?: unknown } | null)?.type;
  if (type === 'entity.parse.failed') return new AppError('ERR_INVALID_INPUT');
  if (type === 'entity.too.large') return new AppError('ERR_INVALID_INPUT', { status: 413 });
  return new AppError('ERR_INTERNAL');
}

/** `<METHOD> <route pattern>`; the pattern (`/api/plans/:id`), never the URL with its values. */
function describeOperation(req: Request): { method: string; route: string } {
  const pattern = typeof req.route === 'object' && req.route !== null ? (req.route as { path?: unknown }).path : undefined;
  const route = typeof pattern === 'string' ? `${req.baseUrl}${pattern}` : 'unmatched';
  return { method: req.method, route };
}

export interface ErrorHandlerDeps {
  logger: Logger;
  recordError: RecordError;
}

/**
 * Answers every error as `{ code, fields? }`. Only server faults (status >= 500) are written to the log and to
 * ErrorLog, and only with the allowlisted fields: the error's message, stack and request values are never used.
 * KAPSAM § 4.7 K-26.
 */
export function createErrorHandler({ logger, recordError }: ErrorHandlerDeps): ErrorRequestHandler {
  // Express identifies an error handler by its four parameters
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  return (err, req, res, _next) => {
    const appError = toAppError(err);
    const body: ErrorBody = { code: appError.code };
    if (appError.fields) body.fields = appError.fields;

    const respond = () => {
      if (res.headersSent) {
        res.end();
        return;
      }
      res.status(appError.status).json(body);
    };

    if (appError.status < 500) {
      respond();
      return;
    }

    const { method, route } = describeOperation(req);
    const operation = `${method} ${route}`;
    logger.log('error', {
      operation,
      code: appError.code,
      status: appError.status,
      method,
      route,
      durationMs: Date.now() - (res.locals.startedAt as number),
      requestId: res.locals.requestId as string,
    });
    // The answer waits for the error log row, but a failing write never changes the answer
    recordError({ operation, code: appError.code })
      .catch(() => {
        logger.log('error', { operation: 'record-error-log', code: 'ERR_DB_UNAVAILABLE' });
      })
      .finally(respond);
  };
}
