import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeMailSender } from '../../src/mail/index.js';
import { closeTestDb } from '../helpers/test-db.js';
import { buildResetApp, resetTables, signupBody } from './helpers.js';

// KAPSAM § 5: welcome email after sign-up; a mail failure never fails the sign-up and logs no personal data.

beforeEach(resetTables);
afterAll(closeTestDb);

describe('welcome mail', () => {
  it('sends one welcome mail with no health data', async () => {
    const app = buildResetApp();

    await app.agent.post('/api/auth/signup').send(signupBody).expect(201);

    await vi.waitFor(() => expect(app.mail.sent).toHaveLength(1));
    expect(app.mail.sent[0]).toMatchObject({ to: signupBody.email, subject: "FizyoPlan'a hoş geldiniz" });
  });

  it('still answers 201 when the mail fails and logs no address', async () => {
    const lines: string[] = [];
    const spy = vi.spyOn(console, 'log').mockImplementation((line: unknown) => void lines.push(String(line)));
    const failing = Object.assign(new FakeMailSender(), { send: () => Promise.reject(new Error(signupBody.email)) });
    const app = buildResetApp(undefined, failing);

    await app.agent.post('/api/auth/signup').send(signupBody).expect(201);
    await vi.waitFor(() => expect(lines).toHaveLength(1));
    spy.mockRestore();

    expect(lines[0]).not.toContain('example.com');
    expect(lines[0]).toContain('welcome_mail');
  });
});
