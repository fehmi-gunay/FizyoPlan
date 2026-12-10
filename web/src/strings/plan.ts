import type { Message } from './message.ts';

export const planStrings = {} as const;

// ERR_ messages owned by the plan area
export const planErrors = {
  // PL-3b
  ERR_PLAN_NOT_CREATED: {
    title: 'Size uygun egzersiz bulamadık.',
    text: 'Kütüphanemizde şu an ağrı bölgelerinize ve sağlık durumunuza uyan egzersiz yok. Bu sizinle ilgili bir sorun değil; kütüphane büyüdükçe tekrar deneyebilirsiniz.',
  },
  // PL-3c (the same text for all AI and rule-reading errors)
  ERR_AI_TIMEOUT: {
    title: 'Plan şu anda hazırlanamadı.',
    text: 'Sistemde geçici bir sorun oldu; hiçbir şey kaydedilmedi. Birkaç dakika sonra tekrar deneyin.',
  },
  ERR_AI_INVALID_RESPONSE: {
    title: 'Plan şu anda hazırlanamadı.',
    text: 'Sistemde geçici bir sorun oldu; hiçbir şey kaydedilmedi. Birkaç dakika sonra tekrar deneyin.',
  },
  ERR_AI_UNAVAILABLE: {
    title: 'Plan şu anda hazırlanamadı.',
    text: 'Sistemde geçici bir sorun oldu; hiçbir şey kaydedilmedi. Birkaç dakika sonra tekrar deneyin.',
  },
  ERR_RULE_NOT_FOUND: {
    title: 'Plan şu anda hazırlanamadı.',
    text: 'Sistemde geçici bir sorun oldu; hiçbir şey kaydedilmedi. Birkaç dakika sonra tekrar deneyin.',
  },
} satisfies Record<string, Message>;
