import type { Message } from './message.ts';

// Texts of PL-1 … PL-4 (ekranlar.md § 6–9). The area's ERR_ messages are at the bottom.
export const planStrings = {
  // `newPlan`, not `plan`: the key sits in the shared `tr` object next to the other areas' keys
  newPlan: {
    // PL-1 waiting block (tasarim-dili.md § 7.21)
    creating: {
      title: 'Planınız hazırlanıyor',
      text: 'Anketiniz kontrol ediliyor ve size uygun egzersizler seçiliyor.',
      long: 'Bu 30 saniyeye kadar sürebilir. Sayfayı kapatmayın.',
    },

    // PL-1 entry state: the address was opened without the "Plan oluştur" navigation (reload, bookmark, back button)
    entry: {
      // DECISION: a plan request is sent only by the "Plan oluştur" navigation or this button, never by a reload,
      // back/forward or bookmark of the address — chose an entry frame (title, one sentence, the button) over sending
      // the request again because a repeated request costs an AI call and may show a rate limit; the design has no
      // such frame and KAPSAM is silent. A pending plan sends the user to PL-4 instead.
      title: 'Yeni plan',
      text: 'Anketinize göre size özel 4 haftalık bir plan hazırlanır. Bu 30 saniyeye kadar sürebilir.',
      start: 'Plan oluştur',
      backToToday: "Bugün'e dön",
    },

    // PL-2 risk warning
    risk: {
      title: 'Size plan oluşturamıyoruz',
      alertTitle: 'Bir uzmana başvurun.',
      alertText: 'Şikâyetleriniz ağırsa acil sağlık hizmetine başvurun.',
      reasonsTitle: 'Bu sonuca yol açan cevaplarınız',
      explanation:
        'Bu bir tanı değildir. Bu cevaplar, egzersize başlamadan önce bir uzmanın sizi görmesi gerektiğini gösteriyor. Cevaplarınızdan biri yanlışsa anketi düzeltebilirsiniz.',
      updateSurvey: 'Anketi güncelle',
      backToToday: "Bugün'e dön",
      // "Yakın zamanda ameliyat: Evet" — question words from the survey summary (strings/survey.ts)
      answerYes: (question: string) => `${question}: Evet`,
    },

    // PL-3 could not be created
    failed: {
      title: 'Plan oluşturulamadı',
      // PL-3a: survey missing or invalid (ERR_INVALID_INPUT)
      survey: {
        title: 'Anketinizde eksik cevap var.',
        text: 'Anketi gözden geçirip kaydedin, sonra tekrar plan isteyin.',
      } satisfies Message,
      // PL-3d: K-27 (ERR_RATE_LIMITED)
      rateLimited: {
        title: 'Kısa sürede çok fazla plan istediniz.',
        text: 'Biraz bekleyip tekrar deneyin.',
      } satisfies Message,
      updateSurvey: 'Anketi güncelle',
      backToToday: "Bugün'e dön",
      retry: 'Tekrar dene',
    },

    // PL-4 preview and approval
    preview: {
      title: 'Planınız hazır',
      // "Onaylarsanız bugün (22 Mart Pazartesi) başlar, 18 Nisan Pazar biter."
      description: (start: string, end: string) => `Onaylarsanız bugün (${start}) başlar, ${end} biter.`,
      summaryLabel: 'Plan özeti',
      // Summary facts (ekranlar.md § 9.1): text before + number (drawn big) + text after. A range shows "4-5" when
      // the weeks differ.
      weeks: { before: '', value: '4', after: ' hafta' },
      perWeek: { before: 'Haftada ', after: ' gün' },
      perDay: { before: 'Günde ', after: ' egzersiz' },
      infoTitle: 'Egzersizler uzman onaylı kütüphaneden seçildi ve klinik kurallarla denetlendi.',
      infoText: 'Bir egzersiz ağrınızı artırırsa durun ve egzersizden sonra bildirin.',
      // Day card (tasarim-dili.md § 7.25): a plan not started yet has no done counts
      exerciseCount: (count: number) => `${count} egzersiz`,
      dayTitle: (weekday: string, date: string) => `${weekday} · ${date}`,
      daysLabel: (week: number) => `${week}. hafta günleri`,
      doseReps: (sets: number, reps: number) => `${sets} × ${reps} tekrar`,
      doseTimed: (sets: number, seconds: number) => `${sets} × ${seconds} sn`,
      approve: 'Planı onayla',
      approving: 'Onaylanıyor…',
      reject: 'Reddet',
      // PL-4 ERR_INVALID_STATE (approved or rejected elsewhere) and `{ plan: null }`
      gone: {
        title: 'Bu plan artık onay beklemiyor.',
        text: "Güncel durumu görmek için Bugün sayfasına dönün.",
      } satisfies Message,
      backToToday: "Bugün'e dön",
      // Toasts after a decision (TD-1j, TD-1c)
      approved: 'Planınız başladı.',
      rejected: 'Plan reddedildi.',
    },

    // PL-4b reject dialog (tasarim-dili.md § 7.15)
    rejectDialog: {
      title: 'Planı reddetmek istiyor musunuz?',
      text: 'Reddedilen plan kullanılamaz. İsterseniz anketinizi güncelleyip yeni bir plan isteyebilirsiniz.',
      cancel: 'Vazgeç',
      confirm: 'Planı reddet',
      confirming: 'Reddediliyor…',
    },
  },
} as const;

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
