export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/** Sends one email. Features depend on this interface; tests use the in-memory fake. */
export interface MailSender {
  send(message: MailMessage): Promise<void>;
}
