import type { Message } from './message.ts';

// Texts of the "statistics" area: AD-5 "İstatistik" (ekranlar.md § 38). Numbers are formatted in
// `pages/statistics/format.ts`; the words around them live here.

interface LastWord {
  // Last vowel of the way the number is read ("sekiz" → i)
  vowel: 'a' | 'e' | 'ı' | 'i' | 'o' | 'ö' | 'u' | 'ü';
  endsInVowel?: boolean;
  // Ends in a voiceless consonant (ç, k, ş, t): the ablative takes "t"
  voiceless?: boolean;
}

// How the last spoken word of a number ends: the last non-zero digit, else the tens, "yüz" or "bin" ("sıfır" for 0)
const DIGIT_WORDS: Record<number, LastWord> = {
  0: { vowel: 'ı' },
  1: { vowel: 'i' },
  2: { vowel: 'i', endsInVowel: true },
  3: { vowel: 'ü', voiceless: true },
  4: { vowel: 'ö', voiceless: true },
  5: { vowel: 'e', voiceless: true },
  6: { vowel: 'ı', endsInVowel: true },
  7: { vowel: 'i', endsInVowel: true },
  8: { vowel: 'i' },
  9: { vowel: 'u' },
};
const TENS_WORDS: Record<number, LastWord> = {
  1: { vowel: 'o' },
  2: { vowel: 'i', endsInVowel: true },
  3: { vowel: 'u' },
  4: { vowel: 'ı', voiceless: true },
  5: { vowel: 'i', endsInVowel: true },
  6: { vowel: 'ı', voiceless: true },
  7: { vowel: 'i', voiceless: true },
  8: { vowel: 'e' },
  9: { vowel: 'a' },
};

function lastWord(n: number): LastWord {
  const whole = Math.abs(Math.trunc(n));
  if (whole % 10 !== 0 || whole === 0) return DIGIT_WORDS[whole % 10] ?? { vowel: 'ı' };
  if (whole % 100 !== 0) return TENS_WORDS[Math.floor((whole % 100) / 10)] ?? { vowel: 'ı' };
  if (whole % 1000 !== 0) return { vowel: 'ü' };
  return { vowel: 'i' };
}

const FRONT = 'eiöü';

export type NumberSuffix = 'possessive' | 'dative' | 'ablative';

// A written whole number with its Turkish suffix after an apostrophe, by how the number is read:
// possessive "28'i" (yirmi sekiz-i), "27'si", "1.204'ü"; dative "68'e"; ablative "68'den", "65'ten".
// `text` is the number as it is shown ("1.204"); `n` decides the suffix. A number with decimals gets no suffix.
export function withSuffix(n: number, text: string, kind: NumberSuffix): string {
  if (!Number.isInteger(n)) return text;
  const word = lastWord(n);
  const front = FRONT.includes(word.vowel);
  let suffix: string;
  if (kind === 'possessive') {
    const vowel = 'ei'.includes(word.vowel) ? 'i' : 'aı'.includes(word.vowel) ? 'ı' : 'ou'.includes(word.vowel) ? 'u' : 'ü';
    suffix = `${word.endsInVowel ? 's' : ''}${vowel}`;
  } else if (kind === 'dative') {
    suffix = `${word.endsInVowel ? 'y' : ''}${front ? 'e' : 'a'}`;
  } else {
    suffix = `${word.voiceless ? 't' : 'd'}${front ? 'e' : 'a'}n`;
  }
  return `${text}'${suffix}`;
}

export const statisticsStrings = {
  statistics: {
    title: 'İstatistik',
    // `when` is "7 Nisan 2027, 09:50"
    description: (when: string) => `Bütün planlar ve cevaplar · ${when}`,
    success: {
      title: 'Başarı ölçüleri',
      empty: 'Henüz yok',
      u: {
        title: 'U · Uygun bulunan planlar',
        // Numbers come formatted ("31"); `suitable` carries its suffix ("28'i")
        description: (reviewed: string, suitableWithSuffix: string) =>
          `İncelenen ${reviewed} planın ${suitableWithSuffix} uygun (her planın son uzman kararı).`,
        none: 'Henüz incelenen plan yok.',
      },
      d: {
        title: 'D · Yapılan egzersizler',
        description: (planned: string, doneWithSuffix: string) =>
          `Günü gelmiş ${planned} egzersizin ${doneWithSuffix} yapıldı (kilitli egzersizler sayılmaz).`,
        none: 'Henüz aktif olmuş plan yok.',
      },
    },
    sus: {
      title: 'Kullanılabilirlik (SUS)',
      // Under the target (n < 15, n >= 2)
      targetNote: {
        title: (n: number, target: number) => `${n} cevap var; hedef en az ${target}.`,
        text: 'Sonuç şimdilik ön bilgidir.',
      },
      // Fewer than two answers: no statistics (K-21)
      needTwo: {
        title: 'İstatistik için en az 2 cevap gerekir.',
        text: (n: number) => (n === 0 ? 'Şimdilik cevap yok.' : `Şimdilik ${n} cevap var.`),
      },
      n: {
        title: 'Cevap sayısı (n)',
        description: 'Kullanılabilirlik anketini cevaplayanlar.',
        // While there are too few answers the box names the goal
        descriptionFew: (target: number) => `Hedef en az ${target}.`,
      },
      mean: { title: 'Ortalama (x̄)', description: '0-100 arası SUS puanı.' },
      sd: { title: 'Standart sapma (s)', description: 'Örneklem standart sapması.' },
      t: {
        title: 't değeri',
        // `benchmarkDative` is "68'e"
        description: (benchmarkDative: string, df: string) => `Ölçüt ${benchmarkDative} göre; serbestlik derecesi ${df}.`,
      },
      p: { title: 'p değeri', description: 'İki yönlü; anlamlılık düzeyi 0,05.' },
      // `benchmarkAblative` is "68'den"
      result: {
        higher: (benchmarkAblative: string) => `Ortalama, ölçüt değer ${benchmarkAblative} anlamlı olarak yüksek.`,
        lower: (benchmarkAblative: string) => `Ortalama, ölçüt değer ${benchmarkAblative} anlamlı olarak düşük.`,
        noDifference: (benchmark: string) => `Ortalama ile ${benchmark} arasında anlamlı bir fark yok.`,
        // `pText` is "p = 0,004" or "p < 0,001"
        detail: (df: string, t: string, pText: string, significant: boolean) =>
          `Tek örneklem t-testi, iki yönlü: t(${df}) = ${t}; ${pText} ${significant ? '< 0,05' : '≥ 0,05'}.`,
        detailTiny: (df: string, t: string) => `Tek örneklem t-testi, iki yönlü: t(${df}) = ${t}; p < 0,001.`,
      },
      distribution: {
        title: 'SUS puanlarının dağılımı',
        description: (n: number) => `${n} cevap, 10 puanlık aralıklar.`,
        rangeColumn: 'Puan aralığı',
        countColumn: 'Cevap',
      },
    },
    plans: {
      title: 'Planlar',
      chartTitle: 'Planlar duruma göre',
      description: (total: number) => `Bugüne kadar oluşturulan ${total} plan.`,
      empty: { title: 'Henüz plan yok.', text: 'Kullanıcılar plan oluşturdukça burada görünür.' },
      statusColumn: 'Durum',
      countColumn: 'Plan',
      names: {
        pending_approval: 'Onay bekliyor',
        active: 'Aktif',
        suspended: 'Askıda',
        under_review: 'Yeniden değerlendiriliyor',
        completed: 'Tamamlandı',
        terminated: 'Sonlandırıldı',
      },
    },
    chart: {
      showTable: 'Tablo olarak göster',
      showChart: 'Grafik olarak göster',
      // Read by a screen reader for one row: "Aktif: 18"
      rowLabel: (name: string, value: string) => `${name}: ${value}`,
    },
  },
} as const;

// ERR_ messages owned by this area: none (docs/api/statistics.md "New error codes: none"). A failed load shows the
// common message of its code (GE-1b / GE-1c, ERR_FORBIDDEN for an expert).
export const statisticsErrors = {} satisfies Record<string, Message>;
