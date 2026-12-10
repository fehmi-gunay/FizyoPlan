import type { Message } from './message.ts';
import { commonStrings } from './common.ts';

// Turkish suffixes depend on how the last digit is read ("3,8'den", "2,0'a", "17'si"): small tables, because the
// text is built from numbers. Digit 0-9: [ablative, dative] after the digit's spoken word.
const DIGIT_CASES: readonly (readonly [string, string])[] = [
  ['dan', 'a'], // sıfır
  ['den', 'e'], // bir
  ['den', 'ye'], // iki
  ['ten', 'e'], // üç
  ['ten', 'de'], // dört (dörde)
  ['ten', 'e'], // beş
  ['dan', 'ya'], // altı
  ['den', 'ye'], // yedi
  ['den', 'e'], // sekiz
  ['dan', 'a'], // dokuz
];
// The 3rd person possessive after the spoken number: "17'si", "16'sı", "8'i", "20'si"
const DIGIT_POSSESSIVE = ['ı', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'];
const TENS_POSSESSIVE = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı']; // on, yirmi, otuz, kırk, elli, altmış, ...

function lastDigit(text: string): number {
  return Number(text[text.length - 1]);
}

function withAblative(text: string): string {
  return `${text}'${DIGIT_CASES[lastDigit(text)][0]}`;
}

function withDative(text: string): string {
  const suffix = DIGIT_CASES[lastDigit(text)][1];
  return `${text}'${suffix}`;
}

function withPossessive(n: number): string {
  let suffix: string;
  if (n % 10 !== 0 || n === 0) suffix = DIGIT_POSSESSIVE[n % 10];
  else if (n % 100 !== 0) suffix = TENS_POSSESSIVE[(n % 100) / 10];
  else suffix = 'ü'; // yüz
  return `${n}'${suffix}`;
}

const months = commonStrings.form.months;
const shortMonths = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

// Texts of the "progress" area (PR-1, ekranlar.md § 19, tasarim-dili.md § 7.33).
export const progressStrings = {
  progress: {
    title: 'İlerleme',

    // Page description: "22 Mart – 18 Nisan planı · 3. hafta, 3. gün"
    planRange: (startMonth: number, startDay: number, endMonth: number, endDay: number) =>
      `${startDay} ${months[startMonth]} – ${endDay} ${months[endMonth]} planı`,
    weekAndDay: (week: number, day: number) => `${week}. hafta, ${day}. gün`,
    // DECISION: the design gives the finished text only for "Tamamlandı"; a terminated plan gets the same form with
    // its own word — chose "sonlandırıldı" (the badge word) over saying nothing because the badge alone does not
    // say the plan is over; KAPSAM silent
    finished: 'tamamlandı',
    terminated: 'sonlandırıldı',

    // Summary card: four numbers with their labels (§ 19.1 row 3)
    summaryLabel: 'Planın özeti',
    summary: {
      percent: 'planın yapılan kısmı',
      done: 'yapılan egzersiz',
      untilToday: 'bugüne kadar planlanandan',
      days: 'egzersiz günü',
    },

    // Chart card
    chartTitle: 'Ağrı ve zorluk',
    chartText: 'Egzersiz günlerinde bildirdiğiniz değerlerin günlük ortalaması (0-10).',
    showTable: 'Tablo olarak göster',
    showChart: 'Grafik olarak göster',
    legend: {
      pain: 'Ağrı',
      difficulty: 'Zorluk',
      threshold: 'eşik (planı durduran değer)',
    },
    painThreshold: (value: number) => `Ağrı eşiği ${value}`,
    difficultyThreshold: (value: number) => `Zorluk eşiği ${value}`,
    tableCaption: 'Günlük ağrı ve zorluk ortalamaları',
    tableDay: 'Gün',
    tablePain: 'Ağrı',
    tableDifficulty: 'Zorluk',
    // Axis label "22 Mar" and table day "22 Mart" (month is 0-based)
    shortDate: (month: number, day: number) => `${day} ${shortMonths[month]}`,
    longDate: (month: number, day: number) => `${day} ${months[month]}`,
    // Decimal comma, always one decimal: "3,8", "5,0"
    number: (value: number) => value.toFixed(1).replace('.', ','),

    // Screen reader summary of the chart: "Ağrı 3,8'den 2,0'a, zorluk 5,0'dan 3,0'a indi; 13 egzersiz günü."
    chartSummary: (
      pain: { first: number; last: number },
      difficulty: { first: number; last: number },
      dayCount: number,
    ) => {
      const fmt = (v: number) => v.toFixed(1).replace('.', ',');
      const dir = (s: { first: number; last: number }) =>
        s.last < s.first ? 'indi' : s.last > s.first ? 'çıktı' : 'değişmedi';
      const range = (name: string, s: { first: number; last: number }) =>
        `${name} ${withAblative(fmt(s.first))}, ${withDative(fmt(s.last))}`;
      const days = `${dayCount} egzersiz günü`;
      // DECISION: the design gives one verb for both series; when they differ each series gets its own verb and an
      // unchanged series is said as "değişmedi" — chose this over one wrong verb because the label must stay true
      if (dir(pain) === dir(difficulty) && dir(pain) !== 'değişmedi') {
        return `${range('Ağrı', pain)}, ${range('zorluk', difficulty)} ${dir(pain)}; ${days}.`;
      }
      const part = (name: string, s: { first: number; last: number }) =>
        dir(s) === 'değişmedi' ? `${name} değişmedi (${fmt(s.last)})` : `${range(name, s)} ${dir(s)}`;
      return `${part('Ağrı', pain)}, ${part('zorluk', difficulty)}; ${days}.`;
    },
    // DECISION: one day of data has no direction — chose naming the values over inventing a trend; KAPSAM silent
    chartSummaryOneDay: (pain: number, difficulty: number) =>
      `Ağrı ${pain.toFixed(1).replace('.', ',')}, zorluk ${difficulty.toFixed(1).replace('.', ',')}; 1 egzersiz günü.`,

    // Weeks card
    weeksTitle: 'Haftalar',
    week: (n: number) => `${n}. hafta`,
    weekRange: (startMonth: number, startDay: number, endMonth: number, endDay: number) =>
      startMonth === endMonth
        ? `${startDay} – ${endDay} ${months[endMonth]}`
        : `${startDay} ${months[startMonth]} – ${endDay} ${months[endMonth]}`,
    thisWeek: ' · bu hafta',
    notStarted: 'Henüz başlamadı',
    weekValue: (done: number, total: number, percent: number) => `${done} / ${total} · %${percent}`,
    // Spoken value: "1. hafta, 20 egzersizden 17'si yapıldı"
    weekSpoken: (done: number, total: number) => `${total} egzersizden ${withPossessive(done)} yapıldı`,
    weekPercent: (percent: number) => `%${percent}`,
    pair: (done: number, total: number) => `${done} / ${total}`,

    // Empty blocks (PR-1c, PR-1d)
    noMarks: {
      title: 'Henüz işaretlenmiş egzersiz yok.',
      text: 'Egzersizlerinizi yapıp işaretledikçe ağrı ve zorluk burada görünür.',
    } satisfies Message,
    noPlan: {
      title: 'Henüz planınız yok.',
      text: 'Planınız başlayınca yaptığınız egzersizler ve ağrı ve zorluk değerleriniz burada görünür.',
      createPlan: 'Plan oluştur',
      // DECISION: the design has no text for a user without a survey (the API doc says "Anketi doldur") — chose the
      // doc's button text with the same block over an invented explanation; KAPSAM silent
      fillSurvey: 'Anketi doldur',
    },
    pending: {
      title: 'Planınız onayınızı bekliyor.',
      text: 'Onaylayınca ilerlemeniz burada görünür.',
      review: 'Planı incele',
    },
  },
} as const;

// ERR_ messages owned by this area (ERR_UNAUTHENTICATED, ERR_FORBIDDEN, ERR_DB_CONNECTION live in common files)
export const progressErrors = {} satisfies Record<string, Message>;
