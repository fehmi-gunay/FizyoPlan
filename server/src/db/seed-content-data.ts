import type { ClinicalListKind } from './schema/clinical-list-item.js';
import type { EXERCISE_DIFFICULTIES, EXERCISE_MEASURES, EXERCISE_REGIONS } from './schema/exercise.js';

// Draft clinical content for the specialist (KAPSAM § 7, K-18). Everything here is a draft the specialist reviews:
// lists and rules are seeded as `draft` ("uzman onayı bekliyor" in the panel), the sample exercises are test content
// that never moves to the live database (İP-41). The Turkish labels are specialist content, not UI copy.
// Nothing here is clinical knowledge: the final lists, rules, limits and contraindications are the specialist's
// (İP-19). In particular the Köprü kurma contraindication below is a made-up sample that exercises the K-7 path
// (the candidate list drops an exercise on a condition overlap). Boyun fıtığı stays in the list because the design
// (design/ekranlar.md § 5.1) shows it.

export interface ListItemSeed {
  kind: ClinicalListKind;
  key: string;
  label: string;
}

// Order = display order (design/ekranlar.md § 5.1 step 4 and the PL-2a symptom step).
export const CHRONIC_CONDITIONS: readonly ListItemSeed[] = [
  { kind: 'chronic_condition', key: 'lumbar_disc_herniation', label: 'Bel fıtığı' },
  { kind: 'chronic_condition', key: 'cervical_disc_herniation', label: 'Boyun fıtığı' },
  { kind: 'chronic_condition', key: 'osteoporosis', label: 'Kemik erimesi (osteoporoz)' },
  { kind: 'chronic_condition', key: 'rheumatoid_arthritis', label: 'Romatoid artrit' },
];

export const RED_FLAGS: readonly ListItemSeed[] = [
  { kind: 'red_flag', key: 'groin_numbness', label: 'Kasık bölgesinde uyuşma' },
  { kind: 'red_flag', key: 'bladder_bowel_control_loss', label: 'İdrar ya da dışkı kontrolünde sorun' },
  { kind: 'red_flag', key: 'unexplained_weight_loss', label: 'Açıklanamayan kilo kaybı' },
  { kind: 'red_flag', key: 'fever_with_pain', label: 'Ağrıyla birlikte ateş' },
  { kind: 'red_flag', key: 'night_pain_not_easing', label: 'Geceleri geçmeyen ağrı' },
  { kind: 'red_flag', key: 'progressive_leg_weakness', label: 'Bacaklarda giderek artan güçsüzlük' },
];

/** One `red_flag` rule per red-flag item: the symptom makes the user risky (K-4). Shape: rule-data.ts. */
export function redFlagRuleDescription(label: string): string {
  return `${label} varsa kullanıcı riskli sayılır (taslak).`;
}

// Rule identifiers (`ClinicalRule.ruleKey`): one per red flag, one for the thresholds.
export function redFlagRuleId(symptom: string): string {
  return `red_flag.${symptom}`;
}
export const THRESHOLD_RULE_ID = 'threshold.default';

// K-13, KAPSAM § 7: θa = 7, θz = 9 (draft). No `intensity_limit` rule at the start.
export const THRESHOLD_RULE = {
  description: 'Ağrı ve zorluk eşikleri (taslak): ağrı 7, zorluk 9.',
  constraint: { painThreshold: 7, difficultyThreshold: 9 },
} as const;

export interface ExerciseSeed {
  name: string;
  region: (typeof EXERCISE_REGIONS)[number];
  difficulty: (typeof EXERCISE_DIFFICULTIES)[number];
  contraindications: readonly string[];
  slug: string;
  sets: readonly [number, number];
  /** KAPSAM § 6: the exercise is measured in reps or in duration and has only that range. */
  measure: (typeof EXERCISE_MEASURES)[number];
  /** The range of the measure: reps, or seconds for `duration`. */
  range: readonly [number, number];
}

// Repetition exercises: 8-15 reps; hold exercises (timed): 15-60 s. Plausible sample limits only; the
// specialist sets the real ones.
const REPS = { measure: 'reps', range: [8, 15] } as const;
const HOLD = { measure: 'duration', range: [15, 60] } as const;

export const EXERCISES: readonly ExerciseSeed[] = [
  { name: 'Kedi-deve esnetmesi', region: 'lower_back', difficulty: 'easy', contraindications: [], slug: 'kedi-deve-esnetmesi', sets: [2, 3], ...REPS },
  { name: 'Köprü kurma', region: 'lower_back', difficulty: 'medium', contraindications: ['lumbar_disc_herniation'], slug: 'kopru-kurma', sets: [2, 3], ...REPS },
  { name: 'Kuş-köpek', region: 'lower_back', difficulty: 'medium', contraindications: [], slug: 'kus-kopek', sets: [2, 3], ...REPS },
  { name: 'Leğen kemiği eğme', region: 'lower_back', difficulty: 'easy', contraindications: [], slug: 'legen-kemigi-egme', sets: [2, 3], ...REPS },
  { name: 'Bel esnetme, diz göğse', region: 'lower_back', difficulty: 'easy', contraindications: [], slug: 'bel-esnetme-diz-gogse', sets: [2, 3], ...HOLD },
  { name: 'Kalça köprüsü, tek bacak', region: 'lower_back', difficulty: 'hard', contraindications: [], slug: 'kalca-koprusu-tek-bacak', sets: [2, 3], ...REPS },
  { name: 'Çene içe çekme', region: 'neck', difficulty: 'easy', contraindications: [], slug: 'cene-ice-cekme', sets: [2, 3], ...HOLD },
  { name: 'Boyun yana esnetme', region: 'neck', difficulty: 'easy', contraindications: [], slug: 'boyun-yana-esnetme', sets: [2, 3], ...HOLD },
  { name: 'Boyun döndürme', region: 'neck', difficulty: 'easy', contraindications: [], slug: 'boyun-dondurme', sets: [2, 3], ...REPS },
  { name: 'Boyun izometrik güçlendirme', region: 'neck', difficulty: 'medium', contraindications: [], slug: 'boyun-izometrik-guclendirme', sets: [2, 3], ...HOLD },
  { name: 'Duvarda omuz kaydırma', region: 'shoulder', difficulty: 'easy', contraindications: [], slug: 'duvarda-omuz-kaydirma', sets: [2, 3], ...REPS },
  { name: 'Göğüs açma, oturarak', region: 'shoulder', difficulty: 'easy', contraindications: [], slug: 'gogus-acma-oturarak', sets: [2, 3], ...HOLD },
  { name: 'Kol çevirme, küçük daireler', region: 'shoulder', difficulty: 'easy', contraindications: [], slug: 'kol-cevirme-kucuk-daireler', sets: [2, 3], ...REPS },
  { name: 'Kürek kemiği sıkıştırma', region: 'shoulder', difficulty: 'easy', contraindications: [], slug: 'kurek-kemigi-sikistirma', sets: [2, 3], ...REPS },
  { name: 'Havluyla omuz esnetme', region: 'shoulder', difficulty: 'medium', contraindications: [], slug: 'havluyla-omuz-esnetme', sets: [2, 3], ...HOLD },
  { name: 'Kapı aralığında göğüs esnetme', region: 'shoulder', difficulty: 'medium', contraindications: [], slug: 'kapi-araliginda-gogus-esnetme', sets: [2, 3], ...HOLD },
  { name: 'Ayak bileği pompalama', region: 'knee', difficulty: 'easy', contraindications: [], slug: 'ayak-bilegi-pompalama', sets: [2, 3], ...REPS },
  { name: 'Düz bacak kaldırma', region: 'knee', difficulty: 'easy', contraindications: [], slug: 'duz-bacak-kaldirma', sets: [2, 3], ...REPS },
  { name: 'Diz bükme, yüzüstü', region: 'knee', difficulty: 'easy', contraindications: [], slug: 'diz-bukme-yuzustu', sets: [2, 3], ...REPS },
  { name: 'Duvara yaslanarak çömelme', region: 'knee', difficulty: 'medium', contraindications: [], slug: 'duvara-yaslanarak-comelme', sets: [2, 3], ...HOLD },
];

// Neutral placeholders: the specialist writes the real description and steps.
export const EXERCISE_DESCRIPTION = 'Örnek egzersiz (test içeriği). Açıklamayı uzman yazacak.';
export const EXERCISE_STEPS = 'Örnek egzersiz (test içeriği). Adım adım anlatımı uzman yazacak.';
export const EXERCISE_VIDEO_BASE = 'https://example.com/videos/';
