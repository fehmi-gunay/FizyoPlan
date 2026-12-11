import type { Message } from './message.ts';

// Turkish number suffixes ("8'i", "6'sı"): the ending depends on how the last number word is spoken.
// vowel = the last vowel of the spoken word; endsInVowel = the word ends in a vowel (needs a buffer letter).
interface Spoken {
  vowel: 'ı' | 'i' | 'u' | 'ü';
  endsInVowel: boolean;
}
const spokenDigits: Record<number, Spoken> = {
  0: { vowel: 'ı', endsInVowel: false }, // sıfır
  1: { vowel: 'i', endsInVowel: false }, // bir
  2: { vowel: 'i', endsInVowel: true }, // iki
  3: { vowel: 'ü', endsInVowel: false }, // üç
  4: { vowel: 'ü', endsInVowel: false }, // dört
  5: { vowel: 'i', endsInVowel: false }, // beş
  6: { vowel: 'ı', endsInVowel: true }, // altı
  7: { vowel: 'i', endsInVowel: true }, // yedi
  8: { vowel: 'i', endsInVowel: false }, // sekiz
  9: { vowel: 'u', endsInVowel: false }, // dokuz
};
const spokenTens: Record<number, Spoken> = {
  1: { vowel: 'u', endsInVowel: false }, // on
  2: { vowel: 'i', endsInVowel: true }, // yirmi
  3: { vowel: 'u', endsInVowel: false }, // otuz
  4: { vowel: 'ı', endsInVowel: false }, // kırk
  5: { vowel: 'i', endsInVowel: true }, // elli
  6: { vowel: 'ı', endsInVowel: false }, // altmış
  7: { vowel: 'i', endsInVowel: false }, // yetmiş
  8: { vowel: 'i', endsInVowel: false }, // seksen
  9: { vowel: 'ı', endsInVowel: false }, // doksan
};

function spokenEnding(n: number): Spoken {
  if (n % 10 !== 0) return spokenDigits[n % 10]!;
  if (n % 100 !== 0) return spokenTens[(n % 100) / 10]!;
  if (n % 1000 === 0 && n > 0) return { vowel: 'i', endsInVowel: false }; // bin
  if (n % 100 === 0 && n > 0) return { vowel: 'ü', endsInVowel: false }; // yüz
  return spokenDigits[0]!;
}

// "8'i", "13'ü", "2'yi"
export function accusative(n: number): string {
  const { vowel, endsInVowel } = spokenEnding(n);
  return `${n}'${endsInVowel ? 'y' : ''}${vowel}`;
}

// "6'sı", "3'ü", "2'si"
export function possessive(n: number): string {
  const { vowel, endsInVowel } = spokenEnding(n);
  return `${n}'${endsInVowel ? 's' : ''}${vowel}`;
}

// "Nisan'da", "Mart'ta": the locative ending follows the month's last sound
// Ocak, Şubat, Mart, Nisan, Mayıs, Haziran, Temmuz, Ağustos, Eylül, Ekim, Kasım, Aralık
const monthLocativeSuffix = ["'ta", "'ta", "'ta", "'da", "'ta", "'da", "'da", "'ta", "'de", "'de", "'da", "'ta"];

export function monthLocativeFor(monthIndex: number): string {
  return monthLocativeSuffix[monthIndex] ?? "'da";
}

export const weekdayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'] as const;

// Texts of the "panel-review" area (XP-1 ekranlar.md § 20, XP-2 § 21, tasarim-dili.md § 7.34).
export const panelReviewStrings = {
  panelReview: {
    regions: { lower_back: 'Bel', neck: 'Boyun', shoulder: 'Omuz', knee: 'Diz' },
    activity: { low: 'Az hareketli', medium: 'Orta', high: 'Çok hareketli' },
    yes: 'Evet',
    no: 'Hayır',
    none: 'Yok',

    // XP-1 "Planlar"
    plans: {
      title: 'Planlar',
      description: (total: number, unreviewed: number) =>
        unreviewed === 0 ? `${total} plan · hepsi incelendi` : `${total} plan · ${possessive(unreviewed)} incelenmedi`,
      searchLabel: 'Kullanıcı kodu ara',
      regionFilter: 'Bölge',
      statusFilter: 'Durum',
      all: 'Tümü',
      statusOptions: {
        pending_approval: 'Onay bekliyor',
        active: 'Aktif',
        suspended: 'Askıda',
        under_review: 'Yeniden değerlendiriliyor',
        completed: 'Tamamlandı',
        terminated: 'Sonlandırıldı',
      },
      reviewGroup: 'Uzman kararı',
      reviewChips: {
        unreviewed: 'İncelenmedi',
        not_suitable: 'Uygun değil',
        suitable: 'Uygun',
        all: 'Tümü',
      },
      columns: {
        user: 'Kullanıcı',
        regions: 'Bölgeler',
        status: 'Durum',
        createdAt: 'Oluşturuldu',
        progress: 'İlerleme',
        decision: 'Uzman kararı',
      },
      caption: (sort: 'createdAt' | 'userCode', order: 'asc' | 'desc') => {
        const by = sort === 'createdAt' ? 'oluşturulma tarihine göre' : 'kullanıcı koduna göre';
        const direction =
          sort === 'createdAt'
            ? order === 'desc'
              ? 'yeniden eskiye'
              : 'eskiden yeniye'
            : order === 'asc'
              ? 'küçükten büyüğe'
              : 'büyükten küçüğe';
        return `Planlar, ${by} ${direction}`;
      },
      notStarted: 'Başlamadı',
      notReviewed: 'İncelenmedi',
      // Spoken by a screen reader in the progress cell
      progressSpoken: (done: number, total: number, percent: number) => `${done} / ${total} egzersiz, %${percent}`,
      progressShort: (percent: number) => `%${percent}`,
      cardProgress: (done: number, total: number, percent: number) => `${done} / ${total} · %${percent}`,
      announcement: (total: number) => `${total} plan`,
      summary: (from: number, to: number, total: number) => `${from}–${to} / ${total} plan`,
      noResult: {
        title: 'Bu filtrelere uyan plan yok.',
        text: 'Kodu ya da filtreleri değiştirip tekrar deneyin.',
      },
      none: {
        title: 'Henüz plan yok.',
        text: 'Kullanıcılar plan oluşturdukça burada görünür.',
      },
      allReviewed: {
        title: 'İncelenmemiş plan yok.',
        text: 'Bütün planlara karar verildi.',
        action: 'Bütün planları göster',
      },
    },

    // XP-2 "Plan inceleme"
    review: {
      back: 'Planlar',
      suspendedBox: {
        title: 'Plan askıda.',
        pain: (dayText: string, exercise: string, pain: number, threshold: number) =>
          `${dayText} ${exercise} için ağrı ${pain} bildirildi (eşik ${threshold}).`,
        difficulty: (dayText: string, exercise: string, difficulty: number, threshold: number) =>
          `${dayText} ${exercise} için zorluk ${difficulty} bildirildi (eşik ${threshold}).`,
        outro: 'Kullanıcı anketini güncelleyip yeniden değerlendirme isteyebilir.',
      },
      pendingBox: {
        title: 'Kullanıcı planı henüz onaylamadı.',
        text: 'Onaylarsa 1. gün onay günü olur. Planı şimdiden inceleyebilirsiniz.',
      },
      pendingDescription: (regions: string) => `${regions} · onaylanınca başlar`,
      planSection: 'Plan ve ilerleme',
      weekRange: (from: string, to: string) => `${from} – ${to}`,
      weekProgress: (total: number, done: number) => `${total} egzersizden ${accusative(done)} yapıldı`,
      weekNotStarted: 'Henüz başlamadı',
      dayLabel: (day: number) => `${day}. gün`,
      dayCounterDone: (done: number, total: number) => `${done} / ${total} yapıldı`,
      dayCounterPlanned: (total: number) => `${total} egzersiz`,
      painDifficulty: (pain: number, difficulty: number) => `Ağrı ${pain}, Zorluk ${difficulty}`,
      dayCardsLabel: (week: number) => `${week}. haftanın günleri`,
      // The contract gives no body region per exercise, so the second line names the version the user got
      exerciseVersion: (version: number) => `Sürüm ${version}`,
      doseSetsReps: (sets: number, reps: number) => `${sets} × ${reps}`,
      doseSetsSeconds: (sets: number, seconds: number) => `${sets} × ${seconds} sn`,
      planCard: {
        title: 'Plan',
        status: 'Durum',
        dates: 'Tarihler',
        datesPending: 'Onaylanınca belli olur',
        progress: 'İlerleme',
        lastMarked: 'Son işaret',
        progressValue: (done: number, total: number, percent: number) => `${done} / ${total} (%${percent})`,
      },
      surveyCard: {
        title: 'Kullanılan anket',
        savedAt: 'Kaydedildi',
        age: 'Yaş',
        height: 'Boy',
        weight: 'Kilo',
        activity: 'Aktivite düzeyi',
        regions: 'Ağrı bölgeleri',
        chronic: 'Kronik rahatsızlıklar',
        redFlags: 'Belirtiler',
        surgery: 'Yakın zamanda ameliyat',
        trauma: 'Travma geçmişi',
        cm: (n: number) => `${n} cm`,
        kg: (n: number) => `${n} kg`,
      },
      notFound: {
        title: 'Bu planı bulamadık.',
        text: 'Adres yanlış yazılmış ya da plan kaldırılmış olabilir.',
        action: 'Planlara dön',
      },
    },

    // § 7.34 Uzman kararı kartı
    decision: {
      title: 'Uzman kararı',
      titleAdmin: 'Uzman kararları',
      question: 'Bu plan bu kullanıcı için uygun mu?',
      group: 'Karar',
      suitable: 'Uygun',
      notSuitable: 'Uygun değil',
      noteLabel: 'Not',
      noteHelp: 'Kullanıcı bu notu görmez.',
      noteCounter: (length: number) => `${length} / 500`,
      keepsPlan: 'Karar planı değiştirmez.',
      save: 'Kararı kaydet',
      saveChange: 'Kaydet',
      saving: 'Kaydediliyor…',
      change: 'Kararı değiştir',
      cancel: 'Vazgeç',
      saved: 'Karar kaydedildi.',
      noteTitle: 'Not',
      noNote: 'Not yazılmadı.',
      others: 'Diğer uzmanların kararları',
      adminOnlyExpert: 'Karar vermeyi yalnız uzman yapabilir.',
      noDecisions: 'Henüz uzman kararı yok.',
      errors: {
        required: 'Uygun ya da Uygun değil seçin.',
        tooLong: 'Not en çok 500 karakter olabilir.',
      },
    },
  },
} as const;

// ERR_ messages owned by this area: the area adds no new codes (docs/api/panel-review.md); common ones live in errors.ts
export const panelReviewErrors = {} satisfies Record<string, Message>;
