// One way to compare list keys (red flags, chronic conditions, contraindications, regions, activity levels):
// Unicode NFC, trimmed, lower-cased, with the combining dot above (U+0307) removed. See rule-data.ts for the rule.
// Turkish: 'İ'.toLowerCase() is 'i' + U+0307, so without removing the dot "İLERİ" would not equal "ileri"; and
// 'I'.toLowerCase() is 'i', not 'ı', so "ÇIKIĞI" would not equal "çıkığı". Dotless 'ı' is therefore folded to 'i':
// "ışık", "işik" and "IŞIK" are one key. Folding always goes towards matching, the safe side for contraindications
// and red flags.
const COMBINING_DOT_ABOVE = /\u0307/g;

export function normalizeKey(value: string): string {
  return value
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(COMBINING_DOT_ABOVE, '')
    .normalize('NFC')
    .replaceAll('\u0131', 'i');
}

/** True for an array whose items are all strings (a survey list or an exercise's contraindications). */
export function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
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
