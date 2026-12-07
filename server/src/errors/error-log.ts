import type { MySql2Database } from 'drizzle-orm/mysql2';
import { errorLog } from '../db/schema/error-log.js';
import type { ErrorCode } from './codes.js';

/**
 * What the error log may hold: the operation type and the `ERR_` code, nothing else (the time is added on insert).
 * KAPSAM § 4.7 K-26.
 */
export interface ErrorLogEntry {
  /** `<METHOD> <route pattern>`, e.g. `POST /api/plans/:id`. Never a raw URL, so no path or query values. */
  operation: string;
  code: ErrorCode;
}

export type RecordError = (entry: ErrorLogEntry) => Promise<void>;

/** Writes to the `ErrorLog` table. The insert lists the columns by hand, so no other value can slip in. */
export function createErrorLogWriter(db: MySql2Database<Record<string, unknown>>): RecordError {
  return async ({ operation, code }) => {
    await db.insert(errorLog).values({ operation: operation.slice(0, 120), code, createdAt: new Date() });
  };
}
