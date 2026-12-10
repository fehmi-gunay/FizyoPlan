import type { Message } from './message.ts';

// PL-5 "Planım" and PL-6 "Plan askıda / yeniden değerlendirme" (ekranlar.md § 17, § 18)
export const reassessmentStrings = {
  reassessment: {
    dates: {
      // Monday first
      weekdays: ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'],
      // "7 Nisan'da": the month with its "-de" suffix, in the order of commonStrings.form.months
      monthsAt: [
        "Ocak'ta",
        "Şubat'ta",
        "Mart'ta",
        "Nisan'da",
        "Mayıs'ta",
        "Haziran'da",
        "Temmuz'da",
        "Ağustos'ta",
        "Eylül'de",
        "Ekim'de",
        "Kasım'da",
        "Aralık'ta",
      ],
      today: 'Bugün',
    },

    // PL-5
    myPlan: {
      title: 'Planım',
      // "22 Mart – 18 Nisan · 3. hafta, 3. gün"
      description: (range: string, week: number, day: number) => `${range} · ${week}. hafta, ${day}. gün`,
      // "20 egzersizden 8'i yapıldı" (`done` comes with its suffix: "8'i")
      weekProgress: (total: number, done: string) => `${total} egzersizden ${done} yapıldı`,
      dayTitle: (weekday: string, date: string) => `${weekday} · ${date}`,
      dayCounterDone: (done: number, total: number) => `${done} / ${total} yapıldı`,
      dayCounterPlanned: (count: number) => `${count} egzersiz`,
      daysLabel: (week: number) => `${week}. haftanın günleri`,
      // Spoken name of a link row: "Köprü kurma, 7 Nisan, bekliyor"
      rowLink: (name: string, date: string, status: string) => `${name}, ${date}, ${status}`,
      rowStatusWords: {
        done: 'yapıldı',
        notDone: 'yapılmadı',
        waiting: 'bekliyor',
        locked: 'uzman incelemesinde',
      },
      painDifficulty: (pain: number, difficulty: number) => `Ağrı ${pain}, Zorluk ${difficulty}`,
      dose: {
        reps: (sets: number, reps: number) => `${sets} × ${reps}`,
        timed: (sets: number, seconds: number) => `${sets} × ${seconds} sn`,
      },
      suspendedBox: {
        title: 'Planınız askıya alındı.',
        text: 'Egzersizler durduruldu. Planınıza devam etmek için anketinizi güncelleyip yeniden değerlendirme isteyin.',
        action: 'Ne yapmalıyım?',
      },
      underReviewBox: {
        title: 'Planınız yeniden değerlendiriliyor.',
        text: 'Birkaç saniye sürer.',
        action: 'Sonucu gör',
      },
      pendingBox: {
        title: 'Planınız onayınızı bekliyor.',
        text: '4 haftalık planı inceleyip onaylayınca ilk gün bugün başlar.',
        action: 'Planı incele',
      },
      lockedBox: {
        // DECISION: more than one locked exercise this week — the title counts them instead of naming one;
        // the design names a single exercise (PL-5d) and is silent on several
        titleOne: (name: string) => `${name} uzman incelemesinde.`,
        titleMany: (count: number) => `${count} egzersiz uzman incelemesinde.`,
        text: 'Uzman yeniden onaylayana kadar bu egzersizi yapmayın; işaretlenemez ve ilerlemenize sayılmaz. Planınızın diğer egzersizleri sürüyor.',
        textMany:
          'Uzman yeniden onaylayana kadar bu egzersizleri yapmayın; işaretlenemez ve ilerlemenize sayılmaz. Planınızın diğer egzersizleri sürüyor.',
      },
      empty: {
        noPlan: {
          title: 'Henüz planınız yok.',
          text: 'Sağlık anketinize göre size özel 4 haftalık bir plan oluşturabiliriz.',
          action: 'Plan oluştur',
        },
        noOpenPlan: {
          title: 'Şu anda planınız yok.',
          text: 'Yeni bir plan oluşturabilir ya da aşağıdan geçmiş planlarınıza bakabilirsiniz.',
          action: 'Yeni plan oluştur',
        },
        noSurvey: {
          title: 'Önce sağlık anketini doldurun.',
          text: 'Size uygun bir plan hazırlayabilmemiz için 6 kısa adımda ağrınızı ve sağlık durumunuzu soracağız. Yaklaşık 5 dakika sürer.',
          action: 'Anketi doldur',
        },
      },
    },

    // § 7.30 past plan rows and PL-5f
    history: {
      title: 'Geçmiş planlar',
      // "80 egzersizin 72'si yapıldı (%90)"
      summary: (total: number, done: string, percent: number) => `${total} egzersizin ${done} yapıldı (%${percent})`,
      // "22 Mart – 18 Nisan 2027 planı, tamamlandı, 80 egzersizin 72'si yapıldı"
      rowLabel: (range: string, status: string, summary: string) => `${range} planı, ${status}, ${summary}`,
      back: 'Planım',
      pageTitle: (range: string) => `${range} planı`,
      readOnly: 'Geçmiş plan yalnız görüntülenir',
      // "80 egzersizin 72'si yapıldı (%90) · Geçmiş plan yalnız görüntülenir"
      pageDescription: (summary: string, readOnly: string) => `${summary} · ${readOnly}`,
    },

    // PL-6 askıda
    suspended: {
      title: 'Planınız askıda',
      // "22 Mart – 18 Nisan planı · 7 Nisan'da durduruldu"
      description: (range: string, dateAt: string) => `${range} planı · ${dateAt} durduruldu`,
      why: {
        title: 'Planınızı neden durdurduk?',
        // "Köprü kurma için 7 Nisan'da ağrıyı 7 olarak bildirdiniz."
        reportPain: (exercise: string, dateAt: string, value: number) =>
          `${exercise} için ${dateAt} ağrıyı ${value} olarak bildirdiniz.`,
        reportDifficulty: (exercise: string, dateAt: string, value: number) =>
          `${exercise} için ${dateAt} zorluğu ${value} olarak bildirdiniz.`,
        limitPain: (threshold: number) => `${threshold} ve üstü ağrı, güvenliğiniz için planı durdurur.`,
        limitDifficulty: (threshold: number) => `${threshold} ve üstü zorluk, güvenliğiniz için planı durdurur.`,
        // DECISION: the rule could not be read (reasons empty) — a sentence without numbers; KAPSAM and the design
        // name no text for this case
        unknown: 'Bildirdiğiniz ağrı ya da zorluk, güvenliğiniz için planı durdurdu.',
        advice: 'Ağrınız şiddetliyse ya da geçmiyorsa bir uzmana başvurun.',
      },
      stepsTitle: 'Planınıza devam etmek için',
      stepsLabel: 'Adımlar',
      step1: {
        title: 'Sağlık anketinizi güncelleyin',
        text: 'Ağrınız ya da sağlık durumunuz değiştiyse cevaplarınızı düzeltin; değişmediyse kontrol edip kaydedin.',
        action: 'Anketi güncelle',
        // "Bugün 10:12'de güncellendi."
        done: (when: string) => `${when} güncellendi.`,
        view: 'Anketi gör',
      },
      step2: {
        title: 'Yeniden değerlendirme isteyin',
        text: 'Planınız yeni cevaplarınıza ve son bildiriminize göre kontrol edilir: ya hafifletilerek sürer ya da güvenliğiniz için sonlandırılır.',
        action: 'Yeniden değerlendir',
        pending: 'Değerlendiriliyor…',
        locked: 'Önce anketinizi güncelleyin.',
      },
      stepStateDone: 'tamamlandı',
      stepStateLocked: 'henüz açılmadı',
      stepStateCurrent: 'şimdiki adım',
      // PL-6f
      failedBox: {
        title: 'Planınız şu anda değerlendirilemedi.',
        text: 'Sistemde geçici bir sorun oldu; planınız askıda kalıyor. Birkaç dakika sonra tekrar deneyin.',
      },
      // ERR_INVALID_STATE on "Yeniden değerlendir"
      changedBox: {
        title: 'Planınızın durumu değişti.',
        text: 'Güncel durumu görmek için Planım sayfasına dönün.',
        action: "Planım'a dön",
      },
    },

    // PL-6c
    waiting: {
      title: 'Planınız yeniden değerlendiriliyor',
      text: 'Anketiniz ve son bildiriminiz kontrol ediliyor. Birkaç saniye sürer.',
    },

    // PL-6d, PL-6e and the other results (§ 18.2)
    result: {
      resumed: {
        title: 'Planınız yeniden başladı',
        // "22 Mart – 18 Nisan planı · 18 Nisan'da biter"
        description: (range: string, dateAt: string) => `${range} planı · ${dateAt} biter`,
        alertTitle: 'Planınız yeniden başladı.',
        alertTextOne: 'Güvenliğiniz için bir egzersizin dozunu azalttık. Ağrınız artarsa egzersizi durdurun ve bildirin.',
        // DECISION: more than one reduced exercise — plural wording; the design shows one change
        alertTextMany: 'Güvenliğiniz için bazı egzersizlerin dozunu azalttık. Ağrınız artarsa egzersizleri durdurun ve bildirin.',
        // DECISION: at least one exercise was removed (not only reduced) — the design's "dozunu azalttık" would be
        // wrong, so a sentence that covers both; the list below names each change (Prototype 3 trial, İP-26)
        alertTextLightened: 'Güvenliğiniz için planınızı hafiflettik; değişiklikler aşağıda. Ağrınız artarsa egzersizi durdurun ve bildirin.',
        // DECISION: resumed with no change in the list (the answer allows it) — a sentence that claims no reduction
        alertTextNone: 'Planınız olduğu gibi sürüyor. Ağrınız artarsa egzersizi durdurun ve bildirin.',
        // DECISION: the plan was completed by the reassessment itself (K-14, K-15); the design has no frame for it
        completedTitle: 'Planınız tamamlandı',
        completedAlertTitle: 'Planınız tamamlandı.',
        completedAlertText: 'Kalan egzersizlerin hepsi yapılmıştı; planınız bu değerlendirmeyle tamamlandı.',
        backToday: "Bugün'e dön",
        seePlan: 'Planımı gör',
      },
      terminated: {
        title: 'Planınız sonlandırıldı',
        // "22 Mart – 18 Nisan planı · 7 Nisan'da sonlandırıldı"
        description: (range: string, dateAt: string) => `${range} planı · ${dateAt} sonlandırıldı`,
        noExercises: {
          alertTitle: 'Planınızda egzersiz kalmadı.',
          alertText:
            'Dozu azaltılamayan egzersizleri güvenliğiniz için plandan çıkardık. Ağrınız sürüyorsa bir uzmana başvurun.',
          newPlan: 'Yeni plan oluştur',
        },
        referral: {
          alertTitle: 'Bir uzmana başvurun.',
          alertText: 'Şikâyetleriniz ağırsa acil sağlık hizmetine başvurun.',
          reasonsTitle: 'Bu sonuca yol açan cevaplarınız',
          // Same wording as the plan request result (PL-2)
          recentSurgery: 'Yakın zamanda ameliyat: Evet',
          // DECISION: the design gives only the surgery line; the trauma line follows its pattern
          traumaHistory: 'Yakın zamanda travma: Evet',
          explanation:
            "Bu bir tanı değildir. Güncellediğiniz cevaplar, egzersize devam etmeden önce bir uzmanın sizi görmesi gerektiğini gösteriyor. Planınızın kayıtları Planım'daki geçmiş planlarda durur.",
          updateSurvey: 'Anketi güncelle',
        },
        unassessable: {
          // DECISION: instead of the answers card, the sentence of § 18.2; the explanation about the answers is
          // replaced by the records sentence because it would be wrong here
          sentence: 'Anketinizi değerlendiremedik. Cevaplarınızı kontrol edip yeni bir plan isteyebilirsiniz.',
          records: "Planınızın kayıtları Planım'daki geçmiş planlarda durur.",
        },
        backToday: "Bugün'e dön",
      },
      changesTitle: 'Planınızdaki değişiklikler',
      remainingDays: (days: number) => `Kalan ${days} gün`,
      dose: {
        reps: (sets: number, reps: number) => `${sets} × ${reps} tekrar`,
        timed: (sets: number, seconds: number) => `${sets} × ${seconds} sn`,
      },
    },

  },
} as const;

// ERR_ messages owned by this area. No code is new here (docs/api/reassessment.md): ERR_INVALID_STATE, ERR_FORBIDDEN
// and ERR_DB_CONNECTION use the shared texts, and ERR_RULE_NOT_FOUND on "Yeniden değerlendir" is shown as PL-6f.
export const reassessmentErrors = {} satisfies Record<string, Message>;
