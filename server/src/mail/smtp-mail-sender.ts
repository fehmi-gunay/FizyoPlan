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
  const transport = createTransport({ host: settings.host, port: settings.port, secure: false });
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
