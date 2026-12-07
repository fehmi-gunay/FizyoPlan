import { describe, expect, it } from 'vitest';
import { createLogger } from '../../src/logging/logger.js';
import type { LogFields } from '../../src/logging/logger.js';

function capture() {
  const lines: string[] = [];
  return { lines, logger: createLogger((line) => lines.push(line)) };
}

describe('logger (KAPSAM § 4.7 K-26)', () => {
  it('writes one JSON line with level, UTC time and the allowed fields', () => {
    const { lines, logger } = capture();

    logger.log('error', { operation: 'POST /api/plans', code: 'ERR_INTERNAL', status: 500, durationMs: 12 });

    expect(lines).toHaveLength(1);
    const entry = JSON.parse(lines[0] ?? '') as Record<string, unknown>;
    expect(entry).toMatchObject({
      level: 'error',
      operation: 'POST /api/plans',
      code: 'ERR_INTERNAL',
      status: 500,
      durationMs: 12,
    });
    expect(String(entry.time)).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
  });

  it('drops every field that is not on the allowlist, even when typed around', () => {
    const { lines, logger } = capture();
    const sneaky = {
      code: 'ERR_INTERNAL',
      body: { pain: 9 },
      notes: 'my back hurts',
      birthDate: '1990-01-01',
      query: 'pain=9',
    } as unknown as LogFields;

    logger.log('error', sneaky);

    const text = lines.join('\n');
    expect(text).toContain('ERR_INTERNAL');
    expect(text).not.toContain('pain');
    expect(text).not.toContain('my back hurts');
    expect(text).not.toContain('1990');
  });

  it('drops allowlisted keys that carry objects or non-finite numbers', () => {
    const { lines, logger } = capture();
    const odd = { code: { nested: 'x' }, status: Number.NaN, route: '/api/x' } as unknown as LogFields;

    logger.log('warn', odd);

    const entry = JSON.parse(lines[0] ?? '') as Record<string, unknown>;
    expect(entry).not.toHaveProperty('code');
    expect(entry).not.toHaveProperty('status');
    expect(entry).toHaveProperty('route', '/api/x');
  });

  it('shortens a very long string', () => {
    const { lines, logger } = capture();

    logger.log('info', { operation: 'x'.repeat(5000) });

    const entry = JSON.parse(lines[0] ?? '') as { operation: string };
    expect(entry.operation.length).toBe(200);
  });
});
