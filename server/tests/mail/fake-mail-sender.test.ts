import { describe, expect, it } from 'vitest';
import { FakeMailSender } from '../../src/mail/fake-mail-sender.js';

describe('FakeMailSender', () => {
  it('keeps the sent messages in order', async () => {
    const sender = new FakeMailSender();
    await sender.send({ to: 'a@example.com', subject: 's1', text: 't1' });
    await sender.send({ to: 'b@example.com', subject: 's2', text: 't2', html: '<p>t2</p>' });

    expect(sender.sent).toEqual([
      { to: 'a@example.com', subject: 's1', text: 't1' },
      { to: 'b@example.com', subject: 's2', text: 't2', html: '<p>t2</p>' },
    ]);
  });
});
