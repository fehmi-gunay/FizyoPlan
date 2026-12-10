// Mail service. Convention: the Turkish email texts live on the server in `server/src/mail/texts/<area>.ts` (one
// file per area, subject and text as functions of the data); this is the only Turkish UI text on the server, like
// the specialist content. Features receive a `MailSender` as a dependency and never import nodemailer.
import { env } from '../config/env.js';
import type { MailSender } from './mail-sender.js';
import { createSmtpMailSender } from './smtp-mail-sender.js';

export { FakeMailSender } from './fake-mail-sender.js';
export type { MailMessage, MailSender } from './mail-sender.js';
export { createSmtpMailSender, type SmtpSettings } from './smtp-mail-sender.js';

/** The sender the real server uses, configured from SMTP_HOST, SMTP_PORT and MAIL_FROM. */
export function createMailSender(): MailSender {
  return createSmtpMailSender({ host: env.SMTP_HOST, port: env.SMTP_PORT, from: env.MAIL_FROM });
}
