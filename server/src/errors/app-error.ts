import { DEFAULT_STATUS, type ErrorCode } from './codes.js';

/** Why one field was rejected. The web turns code + kind into a message; the API never sends text. */
export type FieldErrorKind = 'required' | 'invalid' | 'too_small' | 'too_big';

/** Keyed by the dot path of the field, e.g. `pain.lowerBack` or `conditions.0`. */
export type FieldErrors = Record<string, FieldErrorKind>;

/** ERR_VERSION_CONFLICT (K-16): who saved the current version and when. Staff names only; no health data. */
export interface VersionConflict {
  currentVersion: number;
  savedBy: { displayName: string } | null;
  /** ISO-8601 UTC */
  savedAt: string;
}

export interface AppErrorOptions {
  /** Overrides the default HTTP status of the code. */
  status?: number;
  fields?: FieldErrors;
  /** Only for ERR_VERSION_CONFLICT. */
  conflict?: VersionConflict;
}

/**
 * The only error a route throws on purpose. The error handler answers it as
 * `{ code, fields? }` with `status`. The Error message is only the code: no text built from an input ever travels
 * with it (KAPSAM § 4.7 K-26).
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fields: FieldErrors | undefined;
  readonly conflict: VersionConflict | undefined;

  constructor(code: ErrorCode, options: AppErrorOptions = {}) {
    super(code);
    this.name = 'AppError';
    this.code = code;
    this.status = options.status ?? DEFAULT_STATUS[code];
    this.fields = options.fields;
    this.conflict = options.conflict;
  }
}
