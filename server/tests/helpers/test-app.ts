import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import type { ErrorLogEntry } from '../../src/errors/error-log.js';
import { createLogger } from '../../src/logging/logger.js';

export interface TestAppOptions {
  /** Probe routes mounted before the 404 and error handlers (a test's own routes). */
  routes?: (app: Express) => void;
  pingDb?: () => Promise<void>;
  /** Replaces the ErrorLog writer; the default collects the entries in `errorLogEntries`. */
  recordError?: (entry: ErrorLogEntry) => Promise<void>;
}

/**
 * The supertest seam for every server test: the real app built by `createApp` with test dependencies.
 * Log lines and ErrorLog entries are collected so a test can inspect exactly what would have been written.
 */
export function buildTestApp(options: TestAppOptions = {}) {
  const logLines: string[] = [];
  const errorLogEntries: ErrorLogEntry[] = [];

  const app = createApp({
    pingDb: options.pingDb ?? (() => Promise.resolve()),
    logger: createLogger((line) => logLines.push(line)),
    recordError:
      options.recordError ??
      ((entry) => {
        errorLogEntries.push(entry);
        return Promise.resolve();
      }),
    routes: options.routes,
  });

  return { app, agent: request(app), logLines, errorLogEntries };
}
