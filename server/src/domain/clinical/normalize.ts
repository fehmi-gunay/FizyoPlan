// One way to compare list keys (red flags, chronic conditions, contraindications, regions, activity levels):
// Unicode NFC, trimmed, lower-cased, with the combining dot above (U+0307) removed. See rule-data.ts for the rule.
// Turkish: 'İ'.toLowerCase() is 'i' + U+0307, so without removing the dot "İLERİ" would not equal "ileri". Dotless
// 'ı' stays a different letter from 'i' (its upper case 'I' lower-cases to 'i', as in the default locale).
const COMBINING_DOT_ABOVE = /̇/g;

export function normalizeKey(value: string): string {
  return value
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(COMBINING_DOT_ABOVE, '')
    .normalize('NFC');
}

export function sameKey(a: string, b: string): boolean {
  return normalizeKey(a) === normalizeKey(b);
}

export function includesKey(list: readonly string[], value: string): boolean {
  const wanted = normalizeKey(value);
  return list.some((item) => normalizeKey(item) === wanted);
}

/** True when the two lists share at least one key. */
export function overlapsKeys(a: readonly string[], b: readonly string[]): boolean {
  const set = new Set(a.map(normalizeKey));
  return b.some((item) => set.has(normalizeKey(item)));
}
