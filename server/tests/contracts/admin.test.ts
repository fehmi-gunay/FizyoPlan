import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  createExpertBody,
  examples,
  expertIdParams,
  expertResponse,
  loginLogsQuery,
  loginLogsResponse,
  overviewResponse,
  setPasswordBody,
  setPasswordResponse,
  usersQuery,
  usersResponse,
} from '../../src/admin/contract.js';

// docs/api/admin.md is the contract the page builds against: every example is valid and is in the doc.

function docJsonBlocks(): unknown[] {
  const text = readFileSync(new URL('../../../docs/api/admin.md', import.meta.url), 'utf8');
  return [...text.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map((match) => JSON.parse(match[1] ?? 'null') as unknown);
}

describe('admin contract', () => {
  it('parses every response example', () => {
    expect(overviewResponse.parse(examples.overview)).toEqual(examples.overview);
    expect(usersResponse.parse(examples.users)).toEqual(examples.users);
    expect(expertResponse.parse(examples.expertPending)).toEqual(examples.expertPending);
    expect(expertResponse.parse(examples.expertClosed)).toEqual(examples.expertClosed);
    expect(loginLogsResponse.parse(examples.loginLogs)).toEqual(examples.loginLogs);
    expect(setPasswordResponse.parse(examples.setPassword)).toEqual(examples.setPassword);
  });

  it('parses every request example', () => {
    expect(usersQuery.safeParse(examples.usersQuery).success).toBe(true);
    expect(createExpertBody.safeParse(examples.createExpertBody).success).toBe(true);
    expect(loginLogsQuery.safeParse(examples.loginLogsQuery).success).toBe(true);
  });

  it('has every example in the doc as the same JSON', () => {
    const blocks = docJsonBlocks();
    for (const [name, example] of Object.entries(examples)) {
      expect(blocks, `example ${name} missing in the doc`).toContainEqual(example);
    }
  });

  it('rejects an expert account outside the doc limits (K-24, KAPSAM § 6)', () => {
    const bad = (patch: Record<string, unknown>) => createExpertBody.safeParse({ ...examples.createExpertBody, ...patch }).success;
    expect(bad({ firstName: '' })).toBe(false);
    expect(bad({ firstName: 'x'.repeat(51) })).toBe(false);
    expect(bad({ lastName: '' })).toBe(false);
    expect(bad({ lastName: 'x'.repeat(51) })).toBe(false);
    expect(bad({ title: 'x'.repeat(31) })).toBe(false);
    expect(bad({ title: 'x'.repeat(30) })).toBe(true);
    expect(bad({ email: 'not-an-email' })).toBe(false);
    expect(bad({ email: `${'x'.repeat(250)}@ornek.com` })).toBe(false);
    const { title, ...withoutTitle } = examples.createExpertBody;
    expect(title).toBe('Fzt.');
    expect(createExpertBody.safeParse(withoutTitle).success).toBe(true);
  });

  it('stores the email trimmed and lower-case', () => {
    const parsed = createExpertBody.parse({ ...examples.createExpertBody, email: '  Selin.Koc@Ornek.com ' });
    expect(parsed.email).toBe('selin.koc@ornek.com');
  });

  it('never reads role, status or ids from the expert body (K-2)', () => {
    const parsed = createExpertBody.parse({ ...examples.createExpertBody, role: 'admin', status: 'active', userId: 1, mustChangePassword: false });
    for (const key of ['role', 'status', 'userId', 'mustChangePassword']) expect(parsed).not.toHaveProperty(key);
  });

  it('checks the new password with the K-1 rule', () => {
    const ok = (value: unknown) => setPasswordBody.safeParse({ newPassword: value }).success;
    expect(ok('ab1'.repeat(3))).toBe(true);
    expect(ok('abc1'.repeat(2))).toBe(true);
    expect(ok('a1'.repeat(3))).toBe(false); // 6 characters
    expect(ok('1'.repeat(9))).toBe(false); // no letter
    expect(ok('a'.repeat(9))).toBe(false); // no digit
    expect(ok('ab1'.repeat(25))).toBe(false); // over 72 bytes
    expect(ok(undefined)).toBe(false);
    expect(setPasswordBody.safeParse({}).success).toBe(false);
  });

  it('reports a too long new password as too_big and a short one as too_small', () => {
    const kinds = (value: string) => setPasswordBody.safeParse({ newPassword: value }).error?.issues.map((issue) => issue.code);
    expect(kinds('ab1'.repeat(25))).toContain('too_big');
    expect(kinds('a1')).toContain('too_small');
  });

  it('limits the user and log queries', () => {
    expect(usersQuery.safeParse({ role: 'owner' }).success).toBe(false);
    expect(usersQuery.safeParse({ account: 'deleted' }).success).toBe(false);
    expect(usersQuery.safeParse({ pageSize: '51' }).success).toBe(false);
    expect(usersQuery.parse({})).toMatchObject({ role: 'all', account: 'all', sort: 'createdAt', order: 'desc', page: 1, pageSize: 20 });
    expect(loginLogsQuery.safeParse({ event: 'login' }).success).toBe(false);
    expect(loginLogsQuery.safeParse({ from: '07.04.2027' }).success).toBe(false);
    expect(loginLogsQuery.safeParse({ q: 'x'.repeat(255) }).success).toBe(false);
    expect(expertIdParams.safeParse({ id: '0' }).success).toBe(false);
  });

  it('marks `to` when the date range ends before it starts (AD-4e)', () => {
    const result = loginLogsQuery.safeParse({ from: '2027-04-07', to: '2027-04-01' });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toContain('to');
    expect(loginLogsQuery.safeParse({ from: '2027-04-07', to: '2027-04-07' }).success).toBe(true);
  });

  it('accepts only real calendar days', () => {
    expect(loginLogsQuery.safeParse({ from: '2027-02-31' }).success).toBe(false);
    expect(loginLogsQuery.safeParse({ to: '2027-13-01' }).success).toBe(false);
    expect(loginLogsQuery.safeParse({ from: '2028-02-29', to: '2028-03-01' }).success).toBe(true);
    expect(overviewResponse.safeParse({ ...examples.overview, today: '2027-02-31' }).success).toBe(false);
  });

  it('uses the auth password rule', async () => {
    const { newSecret } = await import('../../src/auth/schemas.js');
    for (const value of ['ab1'.repeat(3), 'a1'.repeat(3), '1'.repeat(9), 'ab1'.repeat(25)]) {
      expect(setPasswordBody.safeParse({ newPassword: value }).success).toBe(newSecret.safeParse(value).success);
    }
  });

  it('shows names and emails only in the account answers', () => {
    for (const forbidden of ['"birthDate"', '"passwordHash"', '"password"', '"temporaryPassword"']) {
      expect(JSON.stringify(examples)).not.toContain(forbidden);
    }
    expect(() => expertResponse.parse({ ...examples.expertPending, birthDate: '1990-01-01' })).toThrow();
    expect(() => usersResponse.parse({ ...examples.users, items: [{ ...examples.users.items[0], birthDate: '1990-01-01' }] })).toThrow();
  });
});
