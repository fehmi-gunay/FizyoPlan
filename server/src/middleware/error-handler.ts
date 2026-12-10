import { randomUUID } from 'node:crypto';
import type { ErrorRequestHandler, Request, RequestHandler, Response } from 'express';
import { AppError, type FieldErrors, type VersionConflict } from '../errors/app-error.js';
import type { ErrorCode } from '../errors/codes.js';
import type { RecordError } from '../errors/error-log.js';
import type { Logger } from '../logging/logger.js';

/** The one shape of every error answer; the web app (İP-06) is built against it. */
export interface ErrorBody {
  code: ErrorCode;
  fields?: FieldErrors;
  /** Only with ERR_VERSION_CONFLICT (K-16). */
  conflict?: VersionConflict;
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
  // Express routing ignores letter case, so /API/x is an API path too
  if (/^\/api(?:\/|$)/i.test(req.path)) {
    next(new AppError('ERR_NOT_FOUND'));
    return;
  }
  next();
};

/**
 * An error with a 4xx status (body-parser: bad JSON, too large, unsupported charset or encoding; the router: a bad
 * %-encoded parameter) is the client's fault: it keeps its status and is answered as ERR_INVALID_INPUT, so it is
 * never written to ErrorLog. Everything else unknown is a 500.
 */
function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  const { status, statusCode } = (err ?? {}) as { status?: unknown; statusCode?: unknown };
  const clientStatus = [status, statusCode].find((s) => typeof s === 'number' && s >= 400 && s <= 499);
  if (typeof clientStatus === 'number') return new AppError('ERR_INVALID_INPUT', { status: clientStatus });
  return new AppError('ERR_INTERNAL');
}

/**
 * `<METHOD> <route pattern>`; the pattern (`/api/plans/:id`), never the URL with its values. The mount path comes
 * from `mountRouter` because Express resets `req.baseUrl` before an error handler runs.
 */
function describeOperation(req: Request, res: Response): { method: string; route: string } {
  const pattern = typeof req.route === 'object' && req.route !== null ? (req.route as { path?: unknown }).path : undefined;
  const mountPath = (res.locals.mountPath as string | undefined) ?? '';
  const route = typeof pattern === 'string' ? `${mountPath}${pattern}` : 'unmatched';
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
    if (appError.conflict) body.conflict = appError.conflict;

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

    const { method, route } = describeOperation(req, res);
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
