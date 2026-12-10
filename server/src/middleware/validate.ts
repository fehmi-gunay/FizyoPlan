import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError, type FieldErrorKind, type FieldErrors } from '../errors/app-error.js';

/** A longer path can only come from a client-chosen key; it is reported as the source instead. */
const MAX_FIELD_NAME_LENGTH = 100;

type Source = 'body' | 'query' | 'params';

export type ValidationSchemas = Partial<Record<Source, z.ZodType>>;

/** Reads `data` at `path`; undefined when any step is missing. */
function valueAt(data: unknown, path: readonly PropertyKey[]): unknown {
  let current = data;
  for (const key of path) {
    if (typeof current !== 'object' || current === null) return undefined;
    current = (current as Record<PropertyKey, unknown>)[key];
  }
  return current;
}

function kindOf(issue: z.core.$ZodIssue, input: unknown): FieldErrorKind {
  switch (issue.code) {
    case 'too_small':
      return 'too_small';
    case 'too_big':
      return 'too_big';
    case 'invalid_type':
      // zod 4 issues carry no "received" field; a field that is absent in the input is a missing one
      return valueAt(input, issue.path) === undefined ? 'required' : 'invalid';
    default:
      return 'invalid';
  }
}

/**
 * Maps zod issues to `{ "<dot.path>": kind }`. Only the issue's code and path are read (client-chosen key names are replaced by the source): its message and any value
 * are never copied, so the answer cannot echo what the client sent (KAPSAM § 4.7 K-26).
 */
export function issuesToFieldErrors(issues: readonly z.core.$ZodIssue[], input: unknown, source: Source): FieldErrors {
  const fields: FieldErrors = {};
  const add = (key: string, kind: FieldErrorKind) => {
    fields[key] ??= kind;
  };

  for (const issue of issues) {
    // Client-chosen key names (unknown keys, record keys) are never echoed: the source is named instead
    if (issue.code === 'unrecognized_keys' || issue.code === 'invalid_key') {
      add(source, 'invalid');
      continue;
    }
    // An error on the whole value (path []) is named after where it came from
    const path = issue.path.map(String).join('.');
    add(path.length > 0 && path.length <= MAX_FIELD_NAME_LENGTH ? path : source, kindOf(issue, input));
  }
  return fields;
}

/**
 * Validates `req.body`, `req.query` and `req.params` against zod schemas. On success the handler sees the parsed
 * values (unlisted fields removed, types coerced); on failure the request ends with 400 ERR_INVALID_INPUT and a
 * `fields` map. KAPSAM § 4.4 K-3.
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    const parsedValues: Partial<Record<Source, unknown>> = {};
    const fields: FieldErrors = {};

    for (const source of ['body', 'query', 'params'] as const) {
      const schema = schemas[source];
      if (!schema) continue;
      // A request without a body (POST with no payload) has `req.body` undefined in Express 5: a schema that
      // accepts an empty object passes; any other schema still reports `body: required`
      const raw: unknown = req[source];
      const emptyBody = source === 'body' && raw === undefined ? schema.safeParse({}) : undefined;
      const input: unknown = emptyBody?.success ? {} : raw;
      const result = emptyBody?.success ? emptyBody : schema.safeParse(input);
      if (result.success) {
        parsedValues[source] = result.data;
      } else {
        Object.assign(fields, issuesToFieldErrors(result.error.issues, input, source));
      }
    }

    if (Object.keys(fields).length > 0) {
      next(new AppError('ERR_INVALID_INPUT', { fields }));
      return;
    }

    if ('body' in parsedValues) req.body = parsedValues.body;
    // Express 5 defines `req.query` as a getter, so it is replaced with a plain property
    if ('query' in parsedValues) {
      Object.defineProperty(req, 'query', { value: parsedValues.query, writable: true, configurable: true });
    }
    if ('params' in parsedValues) req.params = parsedValues.params as typeof req.params;
    next();
  };
}
