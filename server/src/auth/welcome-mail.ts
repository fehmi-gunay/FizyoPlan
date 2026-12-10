import { env } from '../config/env.js';
import { createLogger } from '../logging/logger.js';
import { createMailSender, FakeMailSender, type MailSender } from '../mail/index.js';
import { welcomeMail } from '../mail/texts/auth.js';

let shared: MailSender | undefined;

/**
 * The sender a router uses when none is injected: SMTP on the real server, an in-memory fake under test so the
 * suite never touches a mail server. Created on first use.
 */
export function defaultMailSender(): MailSender {
  shared ??= env.NODE_ENV === 'test' ? new FakeMailSender() : createMailSender();
  return shared;
}

const logger = createLogger();

/** Logs that a mail failed: the operation and a code only, never the address or the text (KAPSAM § 4.7 K-26). */
export function logMailFailure(operation: string): void {
  logger.log('warn', { operation, code: 'ERR_MAIL_FAILED' });
}

/**
 * KAPSAM § 5: the welcome email after sign-up. Sent in the background and never fails the sign-up: a mail error is
 * logged without personal data and swallowed.
 */
export function sendWelcomeMail(mail: MailSender, to: string, firstName: string): void {
  const { subject, text } = welcomeMail(firstName);
  mail.send({ to, subject, text }).catch(() => logMailFailure('welcome_mail'));
}
