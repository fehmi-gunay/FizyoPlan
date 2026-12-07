import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { RecordError } from './errors/error-log.js';
import { createLogger, type Logger } from './logging/logger.js';
import { createErrorHandler, notFoundHandler, requestContext } from './middleware/error-handler.js';

export interface AppDeps {
  /** Resolves when the database answers, rejects when it does not. */
  pingDb: () => Promise<void>;
  /** Defaults to the console logger. */
  logger?: Logger;
  /** Writes one ErrorLog row. Defaults to doing nothing (tests that do not look at the error log). */
  recordError?: RecordError;
  /** Mounts the feature routers (later packages); tests mount probe routes. Runs before the 404 and error handlers. */
  routes?: (app: Express) => void;
}

export function createApp(deps: AppDeps) {
  const app = express();
  const logger = deps.logger ?? createLogger();
  const recordError = deps.recordError ?? (() => Promise.resolve());

  // One reverse proxy (nginx in Docker, which sends X-Forwarded-For) sits in front: the client IP comes from the
  // last X-Forwarded-For entry. Needed so the rate limit (KAPSAM § 4.3 K-27) counts per client, not per proxy.
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(requestContext);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/api/health', async (_req, res) => {
    try {
      await deps.pingDb();
      res.json({ status: 'ok' });
    } catch {
      // Answered here, not thrown: a container health check polls this route and would fill ErrorLog while down
      res.status(503).json({ code: 'ERR_DB_UNAVAILABLE' });
    }
  });

  deps.routes?.(app);

  app.use(notFoundHandler);
  app.use(createErrorHandler({ logger, recordError }));

  return app;
}
