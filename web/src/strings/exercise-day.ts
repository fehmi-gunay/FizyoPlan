import type { Message } from './message.ts';

// Texts of EX-1 "Egzersiz detayı ve video" and EX-2 "Nasıldı?" (ekranlar.md § 10, § 11). Turkish text lives only here.
export const exerciseDayStrings = {
  exerciseDay: {
    back: { today: 'Bugün', plan: 'Planım' },
    regions: { lower_back: 'Bel', neck: 'Boyun', shoulder: 'Omuz', knee: 'Diz' },
    difficulties: { easy: 'Kolay', medium: 'Orta', hard: 'Zor' },
    // "Bel · Orta · 3. hafta, 3. gün"
    description: (region: string, difficulty: string, week: number, weekDay: number) =>
      `${region} · ${difficulty} · ${week}. hafta, ${weekDay}. gün`,
    // Header while the answer has not come; the h1 stays for screen readers
    loadingTitle: 'Egzersiz detayı',

    video: {
      label: (name: string) => `${name} videosu`,
      pause: 'Durdur',
      play: 'Oynat',
      // Time next to the buttons: "0:12 / 0:45"
      time: (current: string, total: string) => `${current} / ${total}`,
      // K-28 second line (tasarim-dili.md § 7.2); the first line is in the shell
      notice: 'Hareketiniz otomatik olarak kontrol edilmez.',
      failed: {
        title: 'Video yüklenemedi.',
        text: 'Adımları okuyarak devam edebilirsiniz.',
        retry: 'Tekrar dene',
      },
    },

    dose: {
      // "3 × 12" + "tekrar" / "2 × 30 sn"
      repsValue: (sets: number, reps: number) => `${sets} × ${reps}`,
      repsUnit: 'tekrar',
      timedValue: (sets: number, seconds: number) => `${sets} × ${seconds} sn`,
      // For screen readers: the symbols read badly
      repsSpoken: (sets: number, reps: number) => `${sets} set, ${reps} tekrar`,
      timedSpoken: (sets: number, seconds: number) => `${sets} set, her set ${seconds} saniye`,
    },

    timer: {
      set: (current: number, total: number) => `Set ${current} / ${total}`,
      start: 'Başlat',
      // DECISION: the button after "Duraklat" — chose "Devam et" over "Başlat" (which would read like a restart)
      // because the design names only "Başlat" for the first start; KAPSAM silent
      resume: 'Devam et',
      pause: 'Duraklat',
      reset: 'Sıfırla',
      // Spoken once when a set ends (ekranlar.md § 10.1 accessibility): "1. set bitti."
      setDoneSpoken: (n: number) => `${n}. set bitti.`,
      setDone: (n: number) => `${n}. set bitti. Hazır olunca ${n + 1}. seti başlatın.`,
      startNext: (n: number) => `${n}. seti başlat`,
      finished: 'Süre doldu',
      finishedHint: "Şimdi Tamamladım'a basabilirsiniz.",
      // Accessible name of the timer card
      label: 'Sayaç',
    },

    steps: { title: 'Nasıl yapılır?' },
    complete: 'Tamamladım',

    done: {
      // DECISION: on a past day "bugün" would be wrong — chose the day-free sentence over naming the day because the
      // design gives the text for today only (EX-1d); KAPSAM silent
      today: 'Bu egzersizi bugün yaptınız.',
      past: 'Bu egzersizi yaptınız.',
      // "Ağrı 2 · Zorluk 3"
      feedback: (pain: number, difficulty: number) => `Ağrı ${pain} · Zorluk ${difficulty}`,
    },

    // EX-1e: "Bu egzersiz 6 Nisan Salı gününe ait."
    past: {
      title: (dateLabel: string) => `Bu egzersiz ${dateLabel} gününe ait.`,
      text: (endLabel: string) => `Yaptıysanız şimdi işaretleyebilirsiniz; plan bitene kadar (${endLabel}) açık.`,
    },

    // EX-1h
    locked: {
      title: 'Bu egzersiz uzman incelemesinde, şimdilik yapmayın.',
      text: 'Uzman yeniden onaylayınca videosu ve adımları burada görünür ve egzersizi işaretleyebilirsiniz. Planınızın diğer egzersizleri sürüyor.',
    },

    // GE-1/GE-2 style blocks of this page
    // DECISION: text for ERR_INVALID_STATE on the page itself (plan not active, or the day has not come) — chose a
    // short neutral sentence over the generic text because the design has no frame for it; KAPSAM silent
    unavailable: {
      title: 'Bu egzersiz şu anda açılamıyor.',
      text: 'Planınız etkin değil ya da bu gün henüz gelmedi.',
    } satisfies Message,
    backToToday: "Bugün'e dön",

    // EX-2 "Nasıldı?"
    rate: {
      title: (name: string) => `${name} nasıldı?`,
      description: 'Egzersiz sırasında ve hemen sonrasında hissettiklerinizi seçin.',
      pain: { label: 'Ağrı', min: '0 hiç yok', max: '10 dayanılmaz', error: 'Ağrı için 0 ile 10 arasında bir değer seçin.' },
      difficulty: {
        label: 'Zorluk',
        min: '0 çok kolay',
        max: '10 yapamadım',
        error: 'Zorluk için 0 ile 10 arasında bir değer seçin.',
      },
      // "7 ve üstü planınızı durdurur."
      thresholdTitle: (value: number) => `${value} ve üstü planınızı durdurur.`,
      thresholdText:
        'Kaydederseniz plan askıya alınır; anketi güncelleyip yeniden değerlendirme istemeniz gerekir.',
      note: { label: 'Not', counter: (length: number, max: number) => `${length} / ${max}` },
      // DECISION: the message when the server says the note is too long (the box stops typing at 500, so this is a
      // fallback only) — chose a plain sentence because the design gives no text; KAPSAM silent
      noteTooLong: 'Not en çok 500 karakter olabilir.',
      cancel: 'Vazgeç',
      save: 'Kaydet',
      saving: 'Kaydediliyor…',
      failed: { title: 'Kaydedilemedi.', text: 'Seçimleriniz duruyor; tekrar deneyin.' } satisfies Message,
      suspended: { title: 'Planınız şu anda askıda; egzersiz işaretlenemez.', action: "Bugün'e dön" },
    },

    saved: 'Kaydedildi.',
  },
} as const;

// No ERR_ code is new in this area (docs/api/exercise-day.md); the shared messages cover the ones it can answer
export const exerciseDayErrors = {} satisfies Record<string, Message>;
