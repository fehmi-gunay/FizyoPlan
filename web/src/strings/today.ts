import type { Message } from './message.ts';

// Texts of TD-1 "Bugün" (ekranlar.md § 4). Numbers get Turkish suffixes by hand ("1'i", "72'sini").

// Third-person possessive ending of a spoken number: bir-i, iki-si, üç-ü, dört-ü, beş-i, altı-sı, yedi-si, sekiz-i,
// dokuz-u; on-u, yirmi-si, otuz-u, kırk-ı, elli-si, altmış-ı, yetmiş-i, seksen-i, doksan-ı, yüz-ü, sıfır-ı
const ONES: Record<number, string> = { 1: 'i', 2: 'si', 3: 'ü', 4: 'ü', 5: 'i', 6: 'sı', 7: 'si', 8: 'i', 9: 'u' };
const TENS: Record<number, string> = {
  0: 'ı',
  10: 'u',
  20: 'si',
  30: 'u',
  40: 'ı',
  50: 'si',
  60: 'ı',
  70: 'i',
  80: 'i',
  90: 'ı',
  100: 'ü',
};

function possessiveEnding(n: number): string {
  const last = n % 10;
  return last === 0 ? (TENS[n] ?? TENS[Math.floor(n / 10) * 10 % 100] ?? 'u') : (ONES[last] ?? 'i');
}

// "1'i" (4 egzersizden 1'i yapıldı)
export function possessive(n: number): string {
  return `${n}'${possessiveEnding(n)}`;
}

// "72'sini" (80 egzersizin 72'sini yaptınız)
export function possessiveAccusative(n: number): string {
  const ending = possessiveEnding(n);
  const vowel = ending.charAt(ending.length - 1);
  const suffix = vowel === 'ı' ? 'nı' : vowel === 'ü' ? 'nü' : vowel === 'u' ? 'nu' : 'ni';
  return `${n}'${ending}${suffix}`;
}

export const todayStrings = {
  today: {
    // "Bugün, 7 Nisan Çarşamba"
    title: (dateLabel: string) => `Bugün, ${dateLabel}`,
    // Index = day of the week from Sunday (0)
    weekdays: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
    weekdaysShort: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
    // "22 Mart" (a month name comes from strings/common.ts `form.months`)
    // "3. hafta, 3. gün · 4 egzersizden 1'i yapıldı"
    planDay: (week: number, dayInWeek: number) => `${week}. hafta, ${dayInWeek}. gün`,
    progressSentence: (done: number, total: number) => `${total} egzersizden ${possessive(done)} yapıldı`,
    restDaySentence: 'Dinlenme günü',
    welcome: (firstName: string) => `Hoş geldiniz, ${firstName}.`,

    noSurvey: {
      title: 'Önce sağlık anketini doldurun.',
      text: 'Size uygun bir plan hazırlayabilmemiz için 6 kısa adımda ağrınızı ve sağlık durumunuzu soracağız. Yaklaşık 5 dakika sürer.',
      action: 'Anketi doldur',
    },
    noPlan: {
      title: 'Henüz planınız yok.',
      text: 'Sağlık anketinize göre size özel 4 haftalık bir plan oluşturabiliriz.',
      action: 'Plan oluştur',
      updateSurvey: 'Anketi güncelle',
    },
    pending: {
      title: 'Planınız onayınızı bekliyor.',
      text: '4 haftalık planı inceleyip onaylayınca ilk gün bugün başlar.',
      action: 'Planı incele',
    },
    underReview: {
      title: 'Planınız yeniden değerlendiriliyor.',
      text: "Birkaç saniye sürer; sonucu Planım'da görebilirsiniz.",
      action: 'Sonucu gör',
    },
    suspended: {
      title: 'Planınız askıya alındı.',
      // "Köprü kurma için ağrıyı 7 olarak bildirdiniz. …"
      reasonPain: (exercise: string, value: number) => `${exercise} için ağrıyı ${value} olarak bildirdiniz.`,
      reasonDifficulty: (exercise: string, value: number) => `${exercise} için zorluğu ${value} olarak bildirdiniz.`,
      // DECISION: the sentence when the threshold rule could not be read (K-13, `reasons` empty) — chose a sentence
      // that names the exercise but no value over inventing a number, because the design and KAPSAM are silent.
      reasonUnknown: (exercise: string) => `${exercise} kaydınız güvenlik kontrolünü geçmedi.`,
      body: 'Güvenliğiniz için egzersizleri durdurduk. Anketinizi güncelleyip yeniden değerlendirme isteyin. Ağrınız şiddetliyse bir uzmana başvurun.',
      action: 'Ne yapmalıyım?',
    },
    completed: {
      title: 'Planınızı tamamladınız.',
      // "22 Mart – 18 Nisan planında 80 egzersizin 72'sini yaptınız (%90)."
      text: (range: string, done: number, total: number, percent: number) =>
        `${range} planında ${total} egzersizin ${possessiveAccusative(done)} yaptınız (%${percent}).`,
      // DECISION: the text when the plan has no exercise count (0) — not reachable with a real plan; short text only
      textNoDates: (done: number, total: number, percent: number) =>
        `${total} egzersizin ${possessiveAccusative(done)} yaptınız (%${percent}).`,
      action: 'Yeni plan oluştur',
      updateSurvey: 'Anketi güncelle',
    },

    exercises: {
      title: "Bugünün egzersizleri",
      missedTitle: 'Bu hafta yapılmayanlar',
    },
    rest: {
      title: 'Bugün dinlenme günü.',
      // "Dinlenmek de planın bir parçası. Yarın 4 egzersiziniz var."
      text: (tomorrow: number | null) =>
        // DECISION: tomorrow is 0 or unknown (last plan day) — chose a sentence without a count over guessing, KAPSAM silent
        tomorrow === null
          ? 'Dinlenmek de planın bir parçası.'
          : tomorrow === 0
            ? 'Dinlenmek de planın bir parçası. Yarın da dinlenme günü.'
            : `Dinlenmek de planın bir parçası. Yarın ${tomorrow} egzersiziniz var.`,
    },
    allDone: {
      title: 'Bugünün egzersizleri bitti.',
      text: (tomorrow: number | null) =>
        tomorrow === null
          ? 'Planın son gününü tamamladınız.'
          : tomorrow === 0
            ? 'Yarın dinlenme günü.'
            : `Yarın ${tomorrow} egzersiziniz var.`,
    },

    card: {
      regions: { lower_back: 'Bel', neck: 'Boyun', shoulder: 'Omuz', knee: 'Diz' },
      difficulties: { easy: 'Kolay', medium: 'Orta', hard: 'Zor' },
      dose: (mode: 'reps' | 'timed', sets: number, reps: number, seconds: number) =>
        mode === 'reps' ? `${sets} × ${reps} tekrar` : `${sets} × ${seconds} sn`,
      start: 'Başla',
      // Accessible names: "Köprü kurma: başla"
      startLabel: (name: string) => `${name}: başla`,
      markNow: 'Şimdi işaretle',
      markNowLabel: (name: string) => `${name}: şimdi işaretle`,
      feedback: (pain: number, difficulty: number) => `Ağrı ${pain} · Zorluk ${difficulty}`,
      locked: 'Bu egzersiz uzman incelemesinde, şimdilik yapmayın.',
      // Locked card for screen readers: the name is followed by the state
      lockedLabel: 'Uzman incelemesinde, açılmaz',
    },

    week: {
      title: 'Bu hafta',
      progressLabel: 'Bu hafta',
      // "8 / 20 egzersiz · %40"
      progressText: (done: number, total: number, percent: number) => `${done} / ${total} egzersiz · %${percent}`,
      legendDone: 'yapıldı',
      legendToday: 'bugün',
      legendRest: 'dinlenme (kesik kenar)',
      wholePlan: 'Planımın tamamı',
      stripLabel: 'Haftanın günleri',
      // "7 Nisan Çarşamba, bugün, 4 egzersizden 1'i yapıldı"
      dayLabel: (dateLabel: string, kind: 'today' | 'rest' | 'done' | 'partial' | 'future', done: number, total: number) => {
        switch (kind) {
          case 'rest':
            return `${dateLabel}, dinlenme günü`;
          case 'today':
            if (total === 0) return `${dateLabel}, bugün, dinlenme günü`;
            return `${dateLabel}, bugün, ${total} egzersizden ${possessive(done)} yapıldı`;
          case 'done':
            return `${dateLabel}, yapıldı, ${total} egzersizin hepsi`;
          case 'partial':
            return `${dateLabel}, ${total} egzersizden ${possessive(done)} yapıldı`;
          default:
            return `${dateLabel}, ${total} egzersiz`;
        }
      },
    },
  },
} as const;

// No ERR_ code is new in this area (docs/api/today.md); the shared messages cover the three it can answer
export const todayErrors = {} satisfies Record<string, Message>;
