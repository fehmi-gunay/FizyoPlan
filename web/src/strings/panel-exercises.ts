import type { Message } from './message.ts';

// Texts of the "panel-exercises" area (XP-3, XP-4, XP-7): ekranlar.md § 14, § 15, § 16. A text the design does not
// give is marked DECISION.

// Turkish possessive ending of a count: "3'ü", "1'i", "10'u" (the vowel follows how the number is spoken)
function possessiveSuffix(n: number): string {
  if (n === 0) return 'ı';
  if (n % 1000 === 0) return 'i'; // bin
  if (n % 100 === 0) return 'ü'; // yüz
  const lastDigit: Record<number, string> = { 1: 'i', 2: 'si', 3: 'ü', 4: 'ü', 5: 'i', 6: 'sı', 7: 'si', 8: 'i', 9: 'u' };
  const tens: Record<number, string> = { 10: 'u', 20: 'si', 30: 'u', 40: 'ı', 50: 'si', 60: 'ı', 70: 'i', 80: 'i', 90: 'ı' };
  return n % 10 === 0 ? (tens[n % 100] ?? 'i') : (lastDigit[n % 10] ?? 'i');
}

export const panelExercisesStrings = {
  panelExercises: {
    regions: { lower_back: 'Bel', neck: 'Boyun', shoulder: 'Omuz', knee: 'Diz' },
    difficulties: { easy: 'Kolay', medium: 'Orta', hard: 'Zor' },
    measures: { reps: 'Tekrar', duration: 'Süre' },
    // "Bel · Orta · Sürüm 2" (detail and form headers, list cards)
    meta: (region: string, difficulty: string, version: number) => `${region} · ${difficulty} · Sürüm ${version}`,
    seconds: 'sn',

    // XP-3 list (ekranlar.md § 14)
    list: {
      title: 'Egzersizler',
      description: (total: number, pending: number) =>
        pending > 0 ? `${total} egzersiz · ${pending}'${possessiveSuffix(pending)} onay bekliyor` : `${total} egzersiz`,
      newExercise: 'Yeni egzersiz',
      search: 'Egzersiz ara',
      all: 'Tümü',
      regionFilter: 'Bölge',
      difficultyFilter: 'Zorluk',
      approvalFilter: 'Onay durumu',
      approvalAll: 'Tümü',
      approvalPending: 'Onay bekleyen',
      approvalApproved: 'Onaylı',
      caption: (sortedBy: string) => `Egzersizler, ${sortedBy} sıralı`,
      sortedByName: 'ada göre',
      sortedByUpdated: 'güncellenme tarihine göre',
      columns: {
        name: 'Ad',
        region: 'Bölge',
        difficulty: 'Zorluk',
        approval: 'Onay',
        version: 'Sürüm',
        updatedAt: 'Güncellendi',
      },
      summary: (from: number, to: number, total: number) => `${from}–${to} / ${total} egzersiz`,
      resultCount: (count: number) => `${count} egzersiz`,
      noResult: {
        title: 'Bu filtrelere uyan egzersiz yok.',
        text: 'Aramayı ya da filtreleri değiştirip tekrar deneyin.',
      } satisfies Message,
      emptyLibrary: {
        title: 'Henüz egzersiz yok.',
        text: 'İlk egzersizi ekleyin; uzman onayladıktan sonra planlara girer.',
      } satisfies Message,
    },

    // XP-7 detail (ekranlar.md § 15)
    detail: {
      back: 'Egzersizler',
      edit: 'Düzenle',
      approve: 'Onayla',
      approving: 'Onaylanıyor…',
      removeApproval: 'Onayı kaldır',
      removing: 'Kaldırılıyor…',
      howTo: 'Nasıl yapılır?',
      infoTitle: 'Bilgiler',
      approvalTitle: 'Onay ve sürüm',
      none: 'Yok',
      backToList: 'Egzersizlere dön',
      range: (min: number, max: number) => `${min} – ${max}`,
      info: {
        region: 'Bölge',
        difficulty: 'Zorluk',
        measure: 'Ölçü',
        sets: 'Set sayısı',
        reps: 'Tekrar',
        duration: 'Süre',
        contraindications: 'Uygun olmadığı rahatsızlıklar',
      },
      approvalCard: {
        status: 'Onay durumu',
        approved: 'Onaylı',
        pending: 'Onay bekliyor',
        // DECISION: how the card words an exercise whose approval was removed (the badge says "Uzman onayı bekliyor") —
        // chose "Onayı kaldırıldı" over "Onay bekliyor" because it tells the lock apart; KAPSAM silent
        removed: 'Onayı kaldırıldı',
        approver: 'Onaylayan',
        approvedAt: 'Onay tarihi',
        lastApproved: 'Son onaylı sürüm',
        version: 'Sürüm',
        activePlans: 'Aktif planlarda',
        plans: (count: number) => `${count} plan`,
        plansOfVersion: (count: number, version: number) => `${count} plan (${version}. sürüm)`,
        plansLocked: (count: number) => `${count} plan (kilitli)`,
      },
      pendingBox: {
        title: 'Bu sürüm uzman onayı bekliyor.',
        text: 'Onaylanana kadar bu egzersiz yeni planlara girmez.',
        plansOnVersion: (count: number, version: number) => `${count} aktif plan onaylı ${version}. sürümle sürüyor.`,
        adminOnly: 'Onaylamayı yalnız uzman yapabilir.',
      },
      removedBox: {
        title: 'Bu egzersizin onayı kaldırıldı.',
        textWithPlans: (count: number) =>
          `Yeni planlara girmez; ${count} aktif planda kilitli. Yeniden onayladığınızda kilit kalkar.`,
        text: 'Yeni planlara girmez. Yeniden onayladığınızda kilit kalkar.',
      },
      // DECISION: an older version (opened with ?version=N) is read-only; the design has no frame for it — chose a
      // plain info box with a link to the current version over hiding the page because the conflict box links here
      olderBox: {
        title: (version: number) => `Bu, ${version}. sürüm.`,
        text: (current: number) =>
          `Güncel sürüm ${current}. sürüm. Eski bir sürüm değiştirilemez ve onaylanamaz.`,
        link: 'Güncel sürümü aç',
      },
      removeDialog: {
        title: 'Onayı kaldırmak istiyor musunuz?',
        text: (name: string, plans: number) =>
          plans > 0
            ? `${name} yeni planlara girmez ve ${plans} aktif planda kilitlenir: kullanıcılar "Bu egzersiz uzman incelemesinde, şimdilik yapmayın." uyarısını görür ve egzersizi işaretleyemez. Yeniden onayladığınızda kilit kalkar.`
            : `${name} yeni planlara girmez. Yeniden onayladığınızda kilit kalkar.`,
        cancel: 'Vazgeç',
        confirm: 'Onayı kaldır',
      },
      toastApproved: 'Egzersiz onaylandı.',
      toastRemoved: 'Onay kaldırıldı.',
      // The expert approved while a newer version had been saved (ERR_VERSION_CONFLICT on approve)
      approveConflict: {
        title: 'Bu egzersiz siz okurken değişti.',
        text: 'Yeni sürüm yüklendi. Okuyup yeniden onaylayın.',
      } satisfies Message,
    },

    // The video frame (tasarim-dili.md § 7.22)
    video: {
      label: (name: string) => `Önizleme: ${name} videosu`,
      play: 'Oynat',
      pause: 'Durdur',
      failed: 'Video açılamadı.',
      noVideo: 'Video eklenmedi.',
      preview: 'Önizleme',
    },

    // XP-4 form (ekranlar.md § 16)
    form: {
      titleNew: 'Yeni egzersiz',
      titleEdit: 'Egzersizi düzenle',
      descriptionEdit: (name: string, version: number) => `${name} · Sürüm ${version}`,
      backNew: 'Egzersizler',
      statusNew: {
        title: 'Kaydedince egzersiz uzman onayı bekler.',
        text: 'Onaylanana kadar hiçbir plana girmez.',
      } satisfies Message,
      statusEditApproved: {
        title: (next: number) => `Kaydedince ${next}. sürüm oluşur ve uzman onayı bekler.`,
        text: (plans: number, current: number) =>
          plans > 0
            ? `Onaylanana kadar bu egzersiz yeni planlara girmez; ${plans} aktif plan şimdiki ${current}. sürümle devam eder.`
            : 'Onaylanana kadar bu egzersiz yeni planlara girmez.',
      },
      statusEditPending: {
        title: (next: number) => `Kaydedince ${next}. sürüm oluşur.`,
        text: 'Egzersiz onay beklemeye devam eder.',
      },
      conflict: {
        title: 'Bu egzersiz siz düzenlerken değişti.',
        someone: 'Başka bir kullanıcı',
        text: (who: string, when: string, version: number) =>
          `${who} ${when} ${version}. sürümü kaydetti. Yazdıklarınız duruyor. "Yine de kaydet"e basarsanız sizin hâliniz ${
            version + 1
          }. sürüm olur ve onun değişikliklerinin yerine geçer; o da uzman onayı bekler.`,
        link: (version: number) => `${version}. sürümü yeni sekmede aç`,
        today: 'bugün',
      },
      sections: {
        basic: 'Temel bilgiler',
        howTo: 'Nasıl yapılır?',
        video: 'Video',
        dose: 'Doz sınırları',
        contraindications: 'Uygun olmadığı rahatsızlıklar',
      },
      fields: {
        name: 'Ad',
        region: 'Bölge',
        regionPlaceholder: 'Seçin',
        difficulty: 'Zorluk',
        description: 'Açıklama',
        counter: (count: number, max: number) => `${count} / ${max}`,
        steps: 'Adımlar',
        stepsHelp: 'Her adımı ayrı satıra yazın; kullanıcı numaralı liste olarak görür.',
        videoUrl: 'Video adresi',
        videoHelp: 'Videonun sitedeki adresi, örneğin /videolar/kopru-kurma.mp4. Videosuz egzersiz kaydedilemez.',
        doseHelp: 'Plan bu sınırların dışına çıkamaz.',
        measure: 'Ölçü',
        sets: 'Set sayısı',
        reps: 'Tekrar',
        duration: 'Süre',
        min: 'En az',
        max: 'En çok',
        contraindicationsHelp: 'Bu rahatsızlıklardan birini seçen kullanıcının planına girmez.',
        none: 'Hiçbiri',
      },
      cancel: 'Vazgeç',
      save: 'Kaydet',
      saving: 'Kaydediliyor…',
      saveAnyway: 'Yine de kaydet',
      toastSavedEdit: 'Kaydedildi. Yeni sürüm uzman onayı bekliyor.',
      toastSavedNew: 'Egzersiz eklendi. Uzman onayı bekliyor.',
      // Names of the fields in the error summary links
      summaryLabels: {
        name: 'Ad',
        region: 'Bölge',
        difficulty: 'Zorluk',
        description: 'Açıklama',
        steps: 'Adımlar',
        videoUrl: 'Video adresi',
        sets: 'Set sayısı',
        reps: 'Tekrar',
        duration: 'Süre',
        contraindications: 'Uygun olmadığı rahatsızlıklar',
      },
      errors: {
        nameRequired: 'Egzersizin adını yazın.',
        nameTooLong: 'Ad en çok 100 karakter olabilir.',
        regionRequired: 'Bir bölge seçin.',
        difficultyRequired: 'Zorluğu seçin.',
        descriptionRequired: 'Kısa bir açıklama yazın.',
        descriptionTooLong: 'Açıklama en çok 2000 karakter olabilir.',
        stepsRequired: 'En az bir adım yazın.',
        // DECISION: text for the 10000-character cap of the API contract (KAPSAM has none) — own wording in the style of the
        // other length messages
        stepsTooLong: 'Adımlar en çok 10000 karakter olabilir.',
        videoRequired: 'Video adresini yazın.',
        videoWrongForm: 'Video adresi /videolar/ ile başlayan bir .mp4 dosyası olmalı.',
        // DECISION: text for the 500-character cap of the API contract (KAPSAM has none)
        videoTooLong: 'Video adresi en çok 500 karakter olabilir.',
        rangeRequired: 'En az ve en çok değeri yazın.',
        rangeWhole: "0'dan büyük bir tam sayı yazın.",
        rangeOrder: 'En az değer en çok değerden büyük olamaz.',
        // DECISION: text for the upper caps of the API contract (sets and reps 999, duration 3600 s); KAPSAM has none
        rangeTooBig: (max: number) => `Değer ${max} değerinden büyük olamaz.`,
        contraindicationsRequired: 'Birini seçin; yoksa "Hiçbiri"ni seçin.',
      },
    },
  },
} as const;

// ERR_ messages owned by this area. The text of an approve conflict and the 409 of a save have their own boxes.
export const panelExercisesErrors = {
  // DECISION: generic text; the form and the detail page show their own conflict boxes (K-16)
  ERR_VERSION_CONFLICT: {
    title: 'Bu egzersiz siz düzenlerken değişti.',
    text: 'Sayfayı yenileyip güncel sürümü görün.',
  },
} satisfies Record<string, Message>;
