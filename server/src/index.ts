import { createApp } from './app.js';
import { env } from './config/env.js';
import { db, pingDb, pool } from './db/client.js';
import { createErrorLogWriter } from './errors/error-log.js';
import { mountRoutes } from './routes.js';

const app = createApp({ pingDb, recordError: createErrorLogWriter(db), routes: mountRoutes });

const server = app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}/api (${env.NODE_ENV})`);
});

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down.`);
  server.close(() => {
    void pool.end().finally(() => process.exit(0));
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
