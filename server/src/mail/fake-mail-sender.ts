import type { MailMessage, MailSender } from './mail-sender.js';

/** Keeps every message in memory instead of sending it; for tests. */
export class FakeMailSender implements MailSender {
  readonly sent: MailMessage[] = [];

  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }
}
