// Own small logger (decision: no logging package). Structured JSON lines; only an allowlist of fields can be
// written, anything else is dropped, so a request body, a query value or a health value cannot reach the log
// even by mistake. KAPSAM § 4.7 K-26.

export const LOG_FIELDS = ['operation', 'code', 'status', 'method', 'route', 'durationMs', 'requestId'] as const;
export type LogField = (typeof LOG_FIELDS)[number];

export type LogLevel = 'info' | 'warn' | 'error';

/** Only these keys exist on the type, so a caller cannot even name another one. */
export type LogFields = Partial<Record<LogField, string | number>>;

export interface Logger {
  log(level: LogLevel, fields: LogFields): void;
}

const MAX_STRING_LENGTH = 200;

/** Keeps allowlisted keys with a short string or a finite number; drops everything else. */
export function pickAllowedFields(fields: Record<string, unknown>): Record<string, string | number> {
  const picked: Record<string, string | number> = {};
  for (const key of LOG_FIELDS) {
    const value = fields[key];
    if (typeof value === 'string') {
      picked[key] = value.slice(0, MAX_STRING_LENGTH);
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      picked[key] = value;
    }
  }
  return picked;
}

/** `write` receives one JSON line without the line break; the default prints to the console. */
export function createLogger(write: (line: string) => void = (line) => console.log(line)): Logger {
  return {
    log(level, fields) {
      // Filtered at run time as well: JavaScript callers and type casts get no further than the type does
      const allowed = pickAllowedFields(fields);
      write(JSON.stringify({ time: new Date().toISOString(), level, ...allowed }));
    },
  };
}
