import { createTransport } from 'nodemailer';
import type { MailMessage, MailSender } from './mail-sender.js';

export interface SmtpSettings {
  host: string;
  port: number;
  /** Sender address, e.g. `FizyoPlan <noreply@example.com>`. */
  from: string;
}

/** Sends through an SMTP server (Mailpit locally). No login: the local catcher needs none. */
export function createSmtpMailSender(settings: SmtpSettings): MailSender {
  // Short timeouts: with the default ~2 minutes a request would hang when the SMTP server is down
  const transport = createTransport({
    host: settings.host,
    port: settings.port,
    secure: false,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  });
  return {
    async send(message: MailMessage) {
      await transport.sendMail({
        from: settings.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
    },
  };
}
