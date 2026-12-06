import express from 'express';
import helmet from 'helmet';

export interface AppDeps {
  /** Resolves when the database answers, rejects when it does not. */
  pingDb: () => Promise<void>;
}

export function createApp(deps: AppDeps) {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      await deps.pingDb();
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'error', code: 'ERR_DB_UNAVAILABLE' });
    }
  });

  return app;
}
